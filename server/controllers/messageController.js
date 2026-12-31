import axios from "axios"
import Chat from "../models/Chat.js"
import User from "../models/User.js"
import getImageKitClient from "../configs/imageKit.js"
import getOpenAIClient from '../configs/openai.js'

const fetchGeneratedImage = async (url) => {
    const deadline = Date.now() + 90000

    while (Date.now() < deadline) {
        const response = await axios.get(url, {
            responseType: "arraybuffer",
            timeout: Math.min(60000, deadline - Date.now())
        })
        const isIntermediateResponse =
            String(response.headers["is-intermediate-response"]).toLowerCase() === "true"

        if (!isIntermediateResponse) {
            const contentType = response.headers["content-type"]?.split(";")[0]
            if (!contentType?.startsWith("image/")) {
                const error = new Error("ImageKit did not return an image")
                error.code = "IMAGEKIT_IMAGE_NOT_READY"
                throw error
            }

            return response
        }

        await new Promise((resolve) => setTimeout(resolve, Math.min(2000, deadline - Date.now())))
    }

    const error = new Error("ImageKit did not finish preparing the image")
    error.code = "IMAGEKIT_IMAGE_NOT_READY"
    throw error
}

const respondWithGenerationError = (res, error, feature) => {
    console.error(`${feature} generation failed:`, {
        status: error.status,
        code: error.code,
        requestId: error.request_id
    });

    if (error.code === "GEMINI_API_KEY_MISSING") {
        return res.status(503).json({
            success: false,
            message: "Gemini API is not configured yet. Add GEMINI_API_KEY to server/.env and try again."
        });
    }

    if (error.code === "IMAGEKIT_IMAGE_NOT_READY") {
        return res.status(503).json({
            success: false,
            message: "ImageKit did not finish preparing the image. Please try again in a moment."
        });
    }

    if (feature === "Text generation") {
        if (error.status === 401) {
            return res.status(503).json({
                success: false,
                message: "Gemini rejected the API key. Check GEMINI_API_KEY in server/.env and restart the server."
            });
        }

        if (error.status === 403) {
            return res.status(503).json({
                success: false,
                message: "Gemini denied access. Check that this API key can use the Gemini API."
            });
        }

        if (error.status === 404) {
            return res.status(503).json({
                success: false,
                message: "The configured Gemini model is unavailable. Check GEMINI_MODEL in server/.env."
            });
        }

        if (error.status === 429) {
            return res.status(503).json({
                success: false,
                message: "Gemini's quota or rate limit was reached. Check your API plan and try again later."
            });
        }
    }

    if (error.code === "ECONNREFUSED" || error.code === "ETIMEDOUT" || error.code === "ENOTFOUND") {
        return res.status(503).json({
            success: false,
            message: `QuickGPT could not connect to ${feature === "Text generation" ? "Gemini" : "ImageKit"}. Check your server's internet connection and try again.`
        });
    }

    if (error.code === "IMAGEKIT_CONFIG_MISSING") {
        return res.status(503).json({
            success: false,
            message: "Image generation is not configured yet. Add your ImageKit credentials to server/.env and try again."
        });
    }

    return res.status(503).json({
        success: false,
        message: `${feature} is unavailable right now. Please try again later.`
    });
};

// Text-based AI chat message controller
export const textMessageController = async (req, res) => {
    try {
        const userId = req.user._id
        const chatId = req.body.chatId
        const prompt = typeof req.body.prompt === 'string' ? req.body.prompt.trim() : ''
        if (!chatId || !prompt) {
            return res.status(400).json({ success: false, message: "Chat ID and prompt are required" })
        }

        const chat = await Chat.findOne({ userId, _id: chatId })
        if (!chat) return res.status(404).json({ success: false, message: "Chat not found" })

        const creditedUser = await User.findOneAndUpdate(
            { _id: userId, credits: { $gte: 1 } },
            { $inc: { credits: -1 } }
        )
        if (!creditedUser) {
            return res.status(402).json({
                success: false,
                message: "Sorry, you don't have enough credits. Please try again when credits are available."
            })
        }

        chat.messages.push({ role: "user", content: prompt, timestamp: Date.now(), isImage: false })
        try {
            const { choices } = await getOpenAIClient().chat.completions.create({
                model: process.env.GEMINI_MODEL || "gemini-helium",
                messages: [{ role: "user", content: prompt }],
            });
            if (!choices?.[0]?.message?.content) throw new Error("AI returned an empty response")

            const reply = { role: "assistant", content: choices[0].message.content, timestamp: Date.now(), isImage: false }
            chat.messages.push(reply)
            await chat.save()
            return res.json({ success: true, reply })
        } catch (error) {
            await User.updateOne({ _id: userId }, { $inc: { credits: 1 } })
            throw error
        }

    } catch (error) {
        return respondWithGenerationError(res, error, "Text generation")
    }
}

// Image Generation Message Controller
export const imageMessageController = async (req, res) => {
    try {
        const userId = req.user._id;
        const prompt = typeof req.body.prompt === 'string' ? req.body.prompt.trim() : ''
        const chatId = req.body.chatId
        const isPublished = Boolean(req.body.isPublished)
        if (!chatId || !prompt) {
            return res.status(400).json({ success: false, message: "Chat ID and prompt are required" })
        }

        const chat = await Chat.findOne({ userId, _id: chatId })
        if (!chat) return res.status(404).json({ success: false, message: "Chat not found" })

        const creditedUser = await User.findOneAndUpdate(
            { _id: userId, credits: { $gte: 2 } },
            { $inc: { credits: -2 } }
        )
        if (!creditedUser) {
            return res.status(402).json({
                success: false,
                message: "Sorry, you don't have enough credits. Please try again when credits are available."
            })
        }

        try {
            const imagekit = getImageKitClient()
            const encodedPrompt = encodeURIComponent(prompt)
            const generatedImageUrl = `${process.env.IMAGEKIT_URL_ENDPOINT}/ik-genimg-prompt-${encodedPrompt}/quickgpt/${Date.now()}.png?tr=w-800,h-800`;
            const aiImageResponse = await fetchGeneratedImage(generatedImageUrl)
            const contentType = aiImageResponse.headers["content-type"].split(";")[0]
            const base64Image = `data:${contentType};base64,${Buffer.from(aiImageResponse.data).toString('base64')}`;
            const uploadResponse = await imagekit.upload({
                file: base64Image,
                fileName: `${Date.now()}.png`,
                folder: "quickgpt"
            })

            chat.messages.push({ role: "user", content: prompt, timestamp: Date.now(), isImage: false })
            const reply = { role: 'assistant', content: uploadResponse.url, timestamp: Date.now(), isImage: true, isPublished }
            chat.messages.push(reply)
            await chat.save()
            return res.json({ success: true, reply })
        } catch (error) {
            await User.updateOne({ _id: userId }, { $inc: { credits: 2 } })
            throw error
        }

    } catch (error) {
        return respondWithGenerationError(res, error, "Image generation")
    }
}