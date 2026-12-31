import React, { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useAppContext } from '../context/useAppContext'
import { assets } from '../assets/assets'
import moment from 'moment'
import toast from 'react-hot-toast'

const Sidebar = ({ isMenuOpen, setIsMenuOpen }) => {

  const { chats, setSelectedChat, theme, setTheme, user, navigate, createNewChat, axios, setChats, fetchUsersChats, setToken, token } = useAppContext()
  const [search, setSearch] = useState('')
  const [editingChatId, setEditingChatId] = useState(null)
  const [editingName, setEditingName] = useState('')
  const [savingRename, setSavingRename] = useState(false)
  const [chatToDelete, setChatToDelete] = useState(null)
  const [deletingChatId, setDeletingChatId] = useState(null)

  const getChatTitle = (chat) => chat.name && chat.name !== 'New Chat'
    ? chat.name
    : chat.messages[0]?.content.slice(0, 32) || chat.name || 'New Chat'

  const startRename = (event, chat) => {
    event.stopPropagation()
    setEditingChatId(chat._id)
    setEditingName(getChatTitle(chat))
  }

  const cancelRename = (event) => {
    event.stopPropagation()
    setEditingChatId(null)
    setEditingName('')
  }

  const renameChat = async (event, chat) => {
    event.preventDefault()
    event.stopPropagation()
    const name = editingName.trim()
    if (!name) return toast.error('Chat name cannot be empty')
    if (name.length > 80) return toast.error('Chat name must be 80 characters or fewer')

    try {
      setSavingRename(true)
      const { data } = await axios.post(
        '/api/chat/rename',
        { chatId: chat._id, name },
        { headers: { Authorization: token } }
      )
      if (!data.success) {
        toast.error(data.message || 'Could not rename chat')
        return
      }
      setChats((current) => current.map((item) => item._id === chat._id ? data.chat : item))
      setSelectedChat((current) => current?._id === chat._id ? data.chat : current)
      setEditingChatId(null)
      setEditingName('')
      toast.success('Chat renamed')
    } catch (error) {
      toast.error(error.response?.data?.message || error.message)
    } finally {
      setSavingRename(false)
    }
  }

  useEffect(() => {
    if (!chatToDelete) return undefined

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !deletingChatId) setChatToDelete(null)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [chatToDelete, deletingChatId])

  const logout = () => {
    localStorage.removeItem('token')
    setToken(null)
    toast.success('Logged out successfully')
  }

  const deleteChat = async (chatId) => {
    try {
      setDeletingChatId(chatId)
      const { data } = await axios.post('/api/chat/delete', { chatId }, { headers: { Authorization: token } })
      if (!data.success) {
        toast.error(data.message || 'Could not delete chat')
        return
      }

      setChats((current) => current.filter((chat) => chat._id !== chatId))
      await fetchUsersChats()
      setChatToDelete(null)
      toast.success(data.message)
    } catch (error) {
      toast.error(error.response?.data?.message || error.message)
    } finally {
      setDeletingChatId(null)
    }
  }

  return (
    <div className={`flex w-72 min-w-72 shrink-0 flex-col h-screen p-5 dark:bg-linear-to-b from-[#242124]/30 to-[#000000]/30 border-r border-[#80609F]/30 backdrop-blur-3xl transition-all duration-500 max-md:absolute left-0 z-50 md:z-auto ${!isMenuOpen && 'max-md:-translate-x-full'}`}>
      {/* Logo */}
      <img
        src={theme === "dark" ? assets.logo_full : assets.logo_full_dark}
        alt=""
        className="w-full max-w-48"
      />

      {/* New Chat Button */}
      <button
        onClick={async () => {
          if (await createNewChat()) setIsMenuOpen(false)
        }}
        className="flex justify-center items-center w-full py-2 mt-10 text-white bg-linear-to-r from-[#A456F7] to-[#3D81F6] text-sm rounded-md cursor-pointer"
      >
        <span className="mr-2 text-xl">+</span> New Chat
      </button>

      {/* Search Conversations  */}
      <div className="flex items-center gap-2 p-3 mt-4 border border-gray-400 dark:border-white/20 rounded-md">
        <img src={assets.search_icon} className="w-4 not-dark:invert" alt="" />
        <input
          onChange={(e) => setSearch(e.target.value)}
          value={search}
          type="text"
          placeholder="Search Conversations"
          className="text-xs placeholder:text-gray-400 outline-none"
        />
      </div>

      {/* Recent Chats  */}
      {chats.length > 0 && <p className="mt-4 text-sm">Recent Chats</p>}

      <div className="flex-1 overflow-y-scroll mt-3 text-sm space-y-3">
        {chats
          .filter((chat) => {
            const query = search.toLowerCase()
            return chat.name?.toLowerCase().includes(query)
              || chat.messages[0]?.content.toLowerCase().includes(query)
          })
          .map((chat) => (
            <div onClick={() => { navigate('/'); setSelectedChat(chat); setIsMenuOpen(false) }}
              key={chat._id}
              className="p-2 px-4 dark:bg-[#57317C]/10 border border-gray-300 dark:border-[#80609F]/15 rounded-md cursor-pointer flex justify-between group"
            >
              <div className="min-w-0 flex-1">
                {editingChatId === chat._id ? (
                  <form
                    onSubmit={(event) => renameChat(event, chat)}
                    onClick={(event) => event.stopPropagation()}
                    className="flex items-center gap-1"
                  >
                    <input
                      autoFocus
                      value={editingName}
                      maxLength={80}
                      onChange={(event) => setEditingName(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Escape') cancelRename(event)
                      }}
                      aria-label="Chat name"
                      className="min-w-0 flex-1 rounded border border-gray-300 bg-transparent px-1 py-0.5 text-sm outline-none focus:border-purple-500 dark:border-white/20"
                    />
                    <button
                      type="button"
                      disabled={savingRename}
                      onClick={cancelRename}
                      aria-label="Cancel rename"
                      title="Cancel"
                      className="shrink-0 rounded p-1 text-gray-500 hover:bg-gray-200 disabled:opacity-50 dark:hover:bg-white/10"
                    >
                      <img src={assets.close_icon} alt="" className="h-3.5 w-3.5 not-dark:invert" />
                    </button>
                    <button
                      type="submit"
                      disabled={savingRename}
                      aria-label="Save chat name"
                      title="Save"
                      className="shrink-0 rounded p-1 text-purple-600 hover:bg-purple-100 disabled:opacity-50 dark:text-purple-300 dark:hover:bg-white/10"
                    >
                      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-4 w-4">
                        <path d="m5 12 4 4L19 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                  </form>
                ) : (
                  <>
                    <p className="truncate w-full">{getChatTitle(chat)}</p>
                    <p className="text-xs text-gray-500 dark:text-[#B1A6C0]">
                      {moment(chat.updatedAt).fromNow()}
                    </p>
                  </>
                )}
              </div>
              {editingChatId !== chat._id && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="text-xs text-gray-500 opacity-100 transition-opacity hover:text-primary md:opacity-0 md:group-hover:opacity-100"
                    aria-label={`Rename ${getChatTitle(chat)}`}
                    onClick={(event) => startRename(event, chat)}
                  >
                    <img src={assets.helps} className="w-4 not-dark:invert" alt="" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${getChatTitle(chat)}`}
                    className="cursor-pointer transition-opacity md:opacity-0 md:group-hover:opacity-100"
                    onClick={(event) => {
                      event.stopPropagation()
                      setChatToDelete(chat)
                    }}
                  >
                    <img src={assets.bin_icon} className="w-4 not-dark:invert" alt="" />
                  </button>
                </div>
              )}
            </div>
          ))}
      </div>

      {/* Community Images  */}
      <div
        onClick={() => {
          navigate("/community"); setIsMenuOpen(false)
        }}
        className="flex items-center gap-2 p-3 mt-4 border border-gray-300 dark:border-white/15 rounded-md cursor-pointer hover:scale-103 transition-all"
      >
        <img
          src={assets.gallery_icon}
          className="w-4.5 not-dark:invert"
          alt=""
        />
        <div className="flex flex-col text-sm">
          <p>Community Images</p>
        </div>
      </div>

      {/* Credit Balance */}
      <div
        className="flex items-center gap-2 p-3 mt-4 border border-gray-300 dark:border-white/15 rounded-md"
      >
        <img src={assets.diamond_icon} className="w-4.5 dark:invert" alt="" />
        <div className="flex flex-col text-sm">
          <p>Credits : {user?.credits}</p>
          <p className="text-xs text-gray-400">100 credits are included with a new account</p>
        </div>
      </div>

      {/* Dark Mode Toggle  */}
      <div className="flex items-center justify-between gap-2 p-3 mt-4 border border-gray-300 dark:border-white/15 rounded-md">
        <div className="flex items-center gap-2 text-sm">
          <img src={assets.theme_icon} className="w-4 not-dark:invert" alt="" />
          <p>Dark Mode</p>
        </div>
        <label className="relative inline-flex cursor-pointer">
          <input
            onChange={() => setTheme(theme === "dark" ? "light" : "dark")}
            type="checkbox"
            className="sr-only peer"
            checked={theme === "dark"}
          />
          <div className="w-9 h-5 bg-gray-400 rounded-full peer-checked:bg-purple-600 transition-all"></div>
          <span className="absolute left-1 top-1 w-3 h-3 bg-white rounded-full transition-transform peer-checked:translate-x-4"></span>
        </label>
      </div>

      {/* User Account  */}
      <div
        className="flex items-center gap-3 p-3 mt-4 border border-gray-300 dark:border-white/15 rounded-md cursor-pointer group"
      >
        <img
          src={assets.user_icon}
          className="w-7 rounded-full"
          alt=""
        />
        <p className='flex-1 text-sm dark:text-primary truncate'>{user ? user.name : 'Login your account'}</p>
        {user && <img onClick={logout} src={assets.logout_icon} className='h-5 cursor-pointer hidden not-dark:invert group-hover:block' />}
      </div>

      <img onClick={() => setIsMenuOpen(false)} src={assets.close_icon} className='absolute top-3 right-3 w-5 h-5 cursor-pointer md:hidden not-dark:invert' alt="" />
      {chatToDelete && createPortal(
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !deletingChatId) setChatToDelete(null)
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-chat-title"
            aria-describedby="delete-chat-description"
            className="w-full max-w-sm rounded-xl border border-gray-200 bg-white p-6 text-gray-900 shadow-2xl dark:border-white/10 dark:bg-[#242124] dark:text-white"
          >
            <h2 id="delete-chat-title" className="text-lg font-semibold">Delete chat?</h2>
            <p id="delete-chat-description" className="mt-2 text-sm text-gray-600 dark:text-gray-300">
              {`Are you sure you want to delete "${getChatTitle(chatToDelete)}"? This cannot be undone.`}
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                autoFocus
                disabled={Boolean(deletingChatId)}
                onClick={() => setChatToDelete(null)}
                className="rounded-md border border-gray-300 px-4 py-2 text-sm hover:bg-gray-100 disabled:opacity-50 dark:border-white/20 dark:hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(deletingChatId)}
                onClick={() => deleteChat(chatToDelete._id)}
                className="rounded-md bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-700 disabled:opacity-50"
              >
                {deletingChatId === chatToDelete._id ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

export default Sidebar 