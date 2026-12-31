import express from "express";
import { createChat, deleteChat, getChats, renameChat } from "../controllers/chatController.js";
import { protect } from "../middlewares/auth.js";

const chatRouter = express.Router();

chatRouter.post('/create', protect, createChat)
chatRouter.get('/get', protect, getChats)
chatRouter.post('/rename', protect, renameChat)
chatRouter.post('/delete', protect, deleteChat)

export default chatRouter