import Chat from "../models/Chat.js"



// API Controller for creating a new chat

export const createChat = async (req, res) => {
    try {
        const userId = req.user._id

        const chatData = {
            userId,
            messages: [],
            name: "New Chat",
            userName: req.user.name
        }

        const chat = await Chat.create(chatData)
        res.json({ success: true, message: "Chat created", chat })
    } catch (error) {
        res.json({ success: false, message: error.message })
    }
}

export const renameChat = async (req, res) => {
    try {
        const { chatId } = req.body
        const name = typeof req.body.name === "string" ? req.body.name.trim() : ""
        if (!chatId || !name) {
            return res.status(400).json({ success: false, message: "Chat ID and name are required" })
        }
        if (name.length > 80) {
            return res.status(400).json({ success: false, message: "Chat name must be 80 characters or fewer" })
        }

        const chat = await Chat.findOneAndUpdate(
            { _id: chatId, userId: req.user._id },
            { name },
            { new: true }
        )
        if (!chat) {
            return res.status(404).json({ success: false, message: "Chat not found" })
        }

        return res.json({ success: true, chat })
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message })
    }
}

//API Controller for getting all chats

export const getChats = async (req, res) => {
    try {
        const userId = req.user._id
        const chats = await Chat.find({ userId }).sort({ updatedAt: -1 })


        res.json({ success: true, chats })
    } catch (error) {
        res.json({ success: false, message: error.message })
    }
}


// API controller for deleting a chat
export const deleteChat = async (req, res) => {
    try {
        const userId = req.user._id
        const { chatId } = req.body
        if (!chatId) return res.status(400).json({ success: false, message: "Chat ID is required" })

        const result = await Chat.deleteOne({ _id: chatId, userId })
        if (result.deletedCount === 0) {
            return res.status(404).json({ success: false, message: "Chat not found" })
        }
        res.json({ success: true, message: "Chat Deleted" })
    } catch (error) {
        res.json({ success: false, message: error.message })
    }
}