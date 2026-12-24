import { useEffect, useRef, useState, SubmitEvent } from "react";
import { MessageCircle, Send, X } from "lucide-react";
import { Unit } from "../types/weather";
import { isTouchScreen } from "../utils/device";

interface ChatMessage {
    role: "user" | "assistant";
    content: string;
}

interface ChatBotProps {
    unit: Unit;
    place: string; // the city on screen, so "here" makes sense
}

const EXAMPLES = [
    "Among Delhi, Mumbai and Kolkata, which is coldest?",
    "Which of them is best for a vacation this week?",
    "Do I need an umbrella here tomorrow?",
];

export function ChatBot({ unit, place }: ChatBotProps) {
    const [open, setOpen] = useState<boolean>(false);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [text, setText] = useState<string>("");
    const [waiting, setWaiting] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const endRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        endRef.current?.scrollIntoView({ block: "nearest" });
    }, [messages, waiting, error, open]);

    useEffect(() => {
        // On a phone the keyboard would hide the examples and the answers
        if (open && !waiting && !isTouchScreen()) inputRef.current?.focus();
    }, [open, waiting]);

    const send = async (question: string) => {
        const content = question.trim();
        if (!content || waiting) return;
        const next: ChatMessage[] = [...messages, { role: "user", content }];
        setMessages(next);
        setText("");
        setError(null);
        setWaiting(true);
        try {
            const response = await fetch("/api/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ messages: next, unit, place }),
            });
            const json: { reply?: string; message?: string } | null = await response.json().catch(() => null);
            if (!response.ok || !json?.reply) throw new Error(json?.message ?? "The chatbot is unavailable right now.");
            setMessages([...next, { role: "assistant", content: json.reply }]);
        } catch (error) {
            // Put the question back in the box, so it can be sent again
            setMessages(messages);
            setText(content);
            setError(error instanceof Error ? error.message : "Something went wrong.");
        }
        setWaiting(false);
    };

    const handleSubmit = (event: SubmitEvent) => {
        event.preventDefault();
        send(text);
    };

    return (
        <>
            {open && (
                <section
                    role="dialog"
                    aria-label="Weather assistant"
                    onKeyDown={(event) => {
                        if (event.key === "Escape") setOpen(false);
                    }}
                    className="fixed bottom-24 right-4 w-96 h-[28rem] max-h-[calc(100dvh-8rem)] phone:inset-0 phone:w-full phone:h-dvh phone:max-h-none phone:rounded-none phone:border-0 z-40 flex flex-col bg-slate-800 text-white border border-slate-600 rounded-3xl shadow-2xl overflow-hidden"
                >
                    <div className="flex items-center justify-between min-h-14 pl-5 pr-2 border-b border-slate-600/50">
                        <h2 className="font-semibold">Weather assistant</h2>
                        {/* On a phone the chat fills the screen, so it needs its own close button */}
                        <button onClick={() => setOpen(false)} aria-label="Close chat" className="hidden phone:block p-3 cursor-pointer">
                            <X size={20} />
                        </button>
                    </div>

                    <div role="log" aria-live="polite" className="flex-1 overflow-y-auto overscroll-contain p-4 flex flex-col gap-3 text-sm phone:text-base">
                        {messages.length === 0 && !waiting && (
                            <>
                                <p className="text-slate-300">Ask about the weather, or compare cities for a trip.</p>
                                {EXAMPLES.map((example) => (
                                    <button key={example} onClick={() => send(example)} className="text-left min-h-11 px-4 py-2 rounded-2xl border border-slate-600 hover:bg-slate-700 cursor-pointer transition-colors">
                                        {example}
                                    </button>
                                ))}
                            </>
                        )}
                        {messages.map((message, index) => (
                            <p key={index} className={`max-w-[85%] px-4 py-2 rounded-2xl whitespace-pre-line wrap-anywhere ${message.role === "user" ? "self-end bg-blue-700" : "self-start bg-slate-700"}`}>
                                {message.content}
                            </p>
                        ))}
                        {waiting && <p className="self-start px-4 py-2 rounded-2xl bg-slate-700 text-slate-300 animate-pulse">Checking the weather…</p>}
                        {error && <p role="alert" className="text-red-300">{error}</p>}
                        <div ref={endRef} />
                    </div>

                    <form onSubmit={handleSubmit} className="flex gap-2 p-3 border-t border-slate-600/50">
                        <input
                            ref={inputRef}
                            value={text}
                            onChange={(event) => setText(event.target.value)}
                            maxLength={500}
                            disabled={waiting}
                            placeholder="Ask about the weather"
                            aria-label="Your question"
                            autoComplete="off"
                            enterKeyHint="send"
                            className="flex-1 min-w-0 min-h-11 px-4 py-2 bg-slate-900/60 border border-slate-600 rounded-full outline-none focus:ring-2 focus:ring-blue-400 placeholder-slate-400"
                        />
                        <button type="submit" disabled={waiting || !text.trim()} aria-label="Send" className="size-11 shrink-0 flex justify-center items-center rounded-full bg-blue-700 hover:bg-blue-600 disabled:opacity-50 cursor-pointer disabled:cursor-default transition-colors">
                            <Send size={18} />
                        </button>
                    </form>
                </section>
            )}

            <button
                onClick={() => setOpen(!open)}
                aria-expanded={open}
                aria-label={open ? "Close weather assistant" : "Open weather assistant"}
                className={`fixed bottom-5 right-5 phone:bottom-3 phone:right-3 z-40 p-4 phone:p-3 rounded-full bg-blue-700 hover:bg-blue-600 text-white shadow-2xl cursor-pointer transition-colors ${open ? "phone:hidden" : ""}`}
            >
                {open ? <X size={24} /> : <MessageCircle size={24} />}
            </button>
        </>
    )
}
