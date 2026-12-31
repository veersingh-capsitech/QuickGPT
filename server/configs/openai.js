import { OpenAI } from "openai";

let openai;

const getOpenAIClient = () => {
    if (!process.env.GEMINI_API_KEY) {
        const error = new Error("GEMINI_API_KEY is not configured");
        error.code = "GEMINI_API_KEY_MISSING";
        throw error;
    }

    if (!openai) {
        openai = new OpenAI({
            apiKey: process.env.GEMINI_API_KEY,
            baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/"
        });
    }

    return openai;
};

export default getOpenAIClient