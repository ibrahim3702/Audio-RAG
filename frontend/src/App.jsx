import { useMemo, useRef, useState, useEffect } from "react";
import {
    UploadCloud,
    FileAudio,
    FileVideo,
    Loader2,
    Send,
    FileText,
    Plus,
    User
} from "lucide-react";

const STORAGE_KEYS = {
    lectures: "audio-rag-lectures",
    chats: "audio-rag-chat-histories",
    activeLecture: "audio-rag-active-lecture"
};

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";
const API_ENDPOINTS = {
    upload: `${API_BASE_URL}/api/upload`,
    chat: `${API_BASE_URL}/api/chat`
};

const statusMap = {
    empty: {
        label: "Awaiting Upload",
        tone: "bg-neutral-100 text-neutral-600"
    },
    processing: {
        label: "Processing",
        tone: "bg-accent-100 text-accent-600"
    },
    ready: {
        label: "Ready",
        tone: "bg-neutral-900 text-white"
    }
};

const chatEmptyState =
    "Upload a lecture to start asking questions about the transcript.";

const createId = () =>
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const parseJSON = (key, fallback) => {
    if (typeof window === "undefined") return fallback;
    const stored = window.localStorage.getItem(key);
    if (!stored) return fallback;
    try {
        return JSON.parse(stored);
    } catch {
        return fallback;
    }
};

const formatDate = (value) => {
    const date = value ? new Date(value) : null;
    if (!date || Number.isNaN(date.getTime())) return "Unknown date";
    return date.toLocaleDateString(undefined, {
        month: "short",
        day: "2-digit",
        year: "numeric"
    });
};

const formatTime = (value) => {
    const date = value ? new Date(value) : null;
    if (!date || Number.isNaN(date.getTime())) return "";
    return date.toLocaleTimeString(undefined, {
        hour: "2-digit",
        minute: "2-digit"
    });
};

const inferType = (name = "") => {
    const ext = name.split(".").pop()?.toLowerCase();
    const video = ["mp4", "mov", "webm", "mkv", "avi"];
    return video.includes(ext) ? "video" : "audio";
};

export default function App() {
    const [lectures, setLectures] = useState(() =>
        parseJSON(STORAGE_KEYS.lectures, [])
    );
    const [chatHistories, setChatHistories] = useState(() =>
        parseJSON(STORAGE_KEYS.chats, {})
    );
    const [activeLectureId, setActiveLectureId] = useState(() =>
        parseJSON(STORAGE_KEYS.activeLecture, null)
    );
    const [uploadState, setUploadState] = useState("idle");
    const [uploadError, setUploadError] = useState("");
    const [isDragging, setIsDragging] = useState(false);
    const [chatInput, setChatInput] = useState("");
    const [isChatLoading, setIsChatLoading] = useState(false);
    const fileInputRef = useRef(null);

    useEffect(() => {
        window.localStorage.setItem(
            STORAGE_KEYS.lectures,
            JSON.stringify(lectures)
        );
    }, [lectures]);

    useEffect(() => {
        window.localStorage.setItem(
            STORAGE_KEYS.chats,
            JSON.stringify(chatHistories)
        );
    }, [chatHistories]);

    useEffect(() => {
        window.localStorage.setItem(
            STORAGE_KEYS.activeLecture,
            JSON.stringify(activeLectureId)
        );
    }, [activeLectureId]);

    useEffect(() => {
        if (activeLectureId && !lectures.find((item) => item.id === activeLectureId)) {
            setActiveLectureId(null);
        }
    }, [activeLectureId, lectures]);

    const currentLecture = useMemo(() => {
        if (!activeLectureId) return null;
        return lectures.find((lecture) => lecture.id === activeLectureId) || null;
    }, [activeLectureId, lectures]);

    const statusKey = uploadState !== "idle" ? "processing" : currentLecture ? "ready" : "empty";
    const status = statusMap[statusKey];

    const currentChat = currentLecture
        ? chatHistories[currentLecture.id] || []
        : [];

    const handleUpload = async (file) => {
        if (!file) return;
        setUploadError("");
        setUploadState("uploading");
        try {
            const formData = new FormData();
            formData.append("file", file);

            const response = await fetch(API_ENDPOINTS.upload, {
                method: "POST",
                body: formData
            });

            if (!response.ok) {
                throw new Error("Upload failed.");
            }

            const payload = await response.json();
            const lectureId = payload?.lecture_id || payload?.id;
            if (!lectureId) {
                throw new Error("No lecture_id returned.");
            }

            const newLecture = {
                id: lectureId,
                name: file.name,
                date: new Date().toISOString()
            };

            setLectures((prev) => [newLecture, ...prev.filter((item) => item.id !== lectureId)]);
            setChatHistories((prev) => ({
                ...prev,
                [lectureId]: prev[lectureId] || []
            }));
            setActiveLectureId(lectureId);
        } catch (error) {
            setUploadError("Upload failed. Please try again.");
        } finally {
            setUploadState("idle");
        }
    };

    const handleFileChange = (event) => {
        const file = event.target.files?.[0];
        if (file) handleUpload(file);
    };

    const handleDrop = (event) => {
        event.preventDefault();
        setIsDragging(false);
        const file = event.dataTransfer.files?.[0];
        if (file) handleUpload(file);
    };

    const handleSend = async () => {
        if (!chatInput.trim() || !activeLectureId || isChatLoading) return;
        const question = chatInput.trim();
        const timestamp = new Date().toISOString();
        const userMessage = {
            id: createId(),
            role: "user",
            text: question,
            timestamp
        };
        const pendingId = createId();
        const pendingMessage = {
            id: pendingId,
            role: "system",
            text: "Thinking...",
            timestamp: new Date().toISOString(),
            pending: true
        };

        setChatHistories((prev) => {
            const history = prev[activeLectureId] || [];
            return {
                ...prev,
                [activeLectureId]: [...history, userMessage, pendingMessage]
            };
        });
        setChatInput("");
        setIsChatLoading(true);

        try {
            const response = await fetch(API_ENDPOINTS.chat, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    lecture_id: activeLectureId,
                    question
                })
            });

            if (!response.ok) {
                throw new Error("Chat request failed.");
            }

            const payload = await response.json();
            const answer = payload?.answer || payload?.response || "No response received.";

            setChatHistories((prev) => {
                const history = prev[activeLectureId] || [];
                return {
                    ...prev,
                    [activeLectureId]: history.map((message) =>
                        message.id === pendingId
                            ? {
                                ...message,
                                text: answer,
                                pending: false,
                                timestamp: new Date().toISOString()
                            }
                            : message
                    )
                };
            });
        } catch (error) {
            setChatHistories((prev) => {
                const history = prev[activeLectureId] || [];
                return {
                    ...prev,
                    [activeLectureId]: history.map((message) =>
                        message.id === pendingId
                            ? {
                                ...message,
                                text: "We could not reach the assistant. Please try again.",
                                pending: false,
                                timestamp: new Date().toISOString()
                            }
                            : message
                    )
                };
            });
        } finally {
            setIsChatLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-neutral-50 text-neutral-900">
            <div className="flex min-h-screen flex-col md:flex-row">
                <aside className="md:sticky md:top-0 md:h-screen md:w-64 border-b border-neutral-200 bg-white md:border-b-0 md:border-r">
                    <div className="flex h-full flex-col gap-6 px-5 py-6">
                        <button
                            onClick={() => setActiveLectureId(null)}
                            className="flex items-center justify-center gap-2 rounded-xl bg-accent-500 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-accent-600"
                        >
                            <Plus size={16} />
                            New Workspace
                        </button>

                        <div className="flex-1">
                            <p className="mb-3 text-xs font-medium uppercase tracking-wide text-neutral-400">
                                Recent Lectures
                            </p>
                            <div className="space-y-2 overflow-y-auto pr-1">
                                {lectures.length === 0 && (
                                    <div className="rounded-xl border border-dashed border-neutral-200 px-3 py-4 text-center text-xs text-neutral-500">
                                        No uploads yet.
                                    </div>
                                )}
                                {lectures.map((lecture) => {
                                    const Icon = inferType(lecture.name) === "audio" ? FileAudio : FileVideo;
                                    const isActive = lecture.id === activeLectureId;
                                    return (
                                        <button
                                            key={lecture.id}
                                            onClick={() => setActiveLectureId(lecture.id)}
                                            className={`flex w-full items-start gap-3 rounded-xl border px-3 py-3 text-left text-sm transition ${isActive
                                                ? "border-neutral-300 bg-neutral-100"
                                                : "border-transparent hover:bg-neutral-50"
                                                }`}
                                        >
                                            <Icon className="mt-0.5 text-neutral-500" size={18} />
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate font-medium text-neutral-800" title={lecture.name}>
                                                    {lecture.name}
                                                </p>
                                                <p className="text-xs text-neutral-500">
                                                    {formatDate(lecture.date)}
                                                </p>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3">
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-200 text-sm font-semibold text-neutral-700">
                                    EF
                                </div>
                                <div className="text-sm">
                                    <p className="font-medium text-neutral-800">USER</p>
                                    <p className="text-xs text-neutral-500">user@research.edu</p>
                                </div>
                                <User className="ml-auto text-neutral-400" size={18} />
                            </div>
                        </div>
                    </div>
                </aside>

                <main className="flex-1 px-6 py-8">
                    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-neutral-400">
                                Lecture Workspace
                            </p>
                            <h1
                                className="max-w-[520px] truncate text-2xl font-semibold text-neutral-900"
                                title={currentLecture ? currentLecture.name : "Upload a lecture"}
                            >
                                {currentLecture ? currentLecture.name : "Upload a lecture"}
                            </h1>
                            <p className="text-sm text-neutral-500">
                                {currentLecture ? "Ready to query" : "No lecture selected."}
                            </p>
                        </div>
                        <div className="flex items-center gap-3">
                            <span
                                className={`rounded-full px-3 py-1 text-xs font-medium ${status.tone}`}
                            >
                                {status.label}
                            </span>
                        </div>
                    </div>

                    <div className="flex h-[calc(100vh-210px)] flex-col gap-6">
                        <section className="flex flex-1 flex-col rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
                            <div className="mb-4 flex items-center justify-between">
                                <div>
                                    <h2 className="text-lg font-semibold text-neutral-900">Media Hub</h2>
                                    <p className="text-sm text-neutral-500">
                                        Manage uploads and playback for the lecture.
                                    </p>
                                </div>
                            </div>

                            {statusKey === "empty" && (
                                <div className="flex flex-1 items-center justify-center">
                                    <div
                                        onDragOver={(event) => {
                                            event.preventDefault();
                                            setIsDragging(true);
                                        }}
                                        onDragLeave={() => setIsDragging(false)}
                                        onDrop={handleDrop}
                                        className={`flex w-full max-w-xl flex-col items-center gap-4 rounded-2xl border border-dashed px-8 py-12 text-center transition ${isDragging
                                            ? "border-accent-500 bg-accent-100/50"
                                            : "border-neutral-200 bg-neutral-50/70"
                                            }`}
                                    >
                                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-sm">
                                            <UploadCloud className="text-neutral-500" size={22} />
                                        </div>
                                        <div>
                                            <p className="text-base font-medium text-neutral-800">
                                                Drag & drop your lecture audio or video here
                                            </p>
                                            <p className="text-sm text-neutral-500">
                                                or browse to upload from your device
                                            </p>
                                        </div>
                                        {uploadError && (
                                            <p className="text-xs text-red-500">{uploadError}</p>
                                        )}
                                        <button
                                            onClick={() => fileInputRef.current?.click()}
                                            className="rounded-xl border border-neutral-200 bg-white px-4 py-2 text-sm font-medium text-neutral-700 shadow-sm hover:border-neutral-300"
                                        >
                                            Browse Files
                                        </button>
                                        <input
                                            ref={fileInputRef}
                                            type="file"
                                            className="hidden"
                                            onChange={handleFileChange}
                                            accept="audio/*,video/*"
                                        />
                                    </div>
                                </div>
                            )}

                            {statusKey === "processing" && (
                                <div className="flex flex-1 flex-col items-center justify-center gap-6">
                                    <div className="flex items-center gap-3 rounded-full border border-neutral-200 bg-neutral-50 px-4 py-2 text-sm text-neutral-600">
                                        <Loader2 className="animate-spin" size={16} />
                                        Transcribing and indexing lecture...
                                    </div>
                                    <div className="w-full max-w-md">
                                        <div className="h-2 w-full overflow-hidden rounded-full bg-neutral-100">
                                            <div className="h-full w-2/3 rounded-full bg-accent-500"></div>
                                        </div>
                                        <p className="mt-2 text-center text-xs text-neutral-500">
                                            64% complete
                                        </p>
                                    </div>
                                </div>
                            )}

                            {statusKey === "ready" && currentLecture && (
                                <div className="flex flex-1 flex-col gap-6">
                                    <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
                                        <div className="flex items-center gap-3">
                                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-sm">
                                                {inferType(currentLecture.name) === "audio" ? (
                                                    <FileAudio className="text-neutral-500" size={20} />
                                                ) : (
                                                    <FileVideo className="text-neutral-500" size={20} />
                                                )}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p
                                                    className="truncate text-sm font-medium text-neutral-800"
                                                    title={currentLecture.name}
                                                >
                                                    {currentLecture.name}
                                                </p>
                                                <p className="text-xs text-neutral-500">
                                                    Uploaded {formatDate(currentLecture.date)}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </section>

                        <section className="flex flex-1 flex-col rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
                            <div className="mb-4 flex items-center justify-between">
                                <div>
                                    <h2 className="text-lg font-semibold text-neutral-900">
                                        Lecture Q&A
                                    </h2>
                                    <p className="text-sm text-neutral-500">
                                        Ask focused questions and keep notes aligned.
                                    </p>
                                </div>
                                <span className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-600">
                                    {currentLecture ? "Indexed" : "No lecture loaded"}
                                </span>
                            </div>

                            <div className="flex flex-1 flex-col gap-4 overflow-hidden">
                                <div className="flex-1 space-y-4 overflow-y-auto pr-2">
                                    {currentChat.length === 0 && (
                                        <div className="rounded-2xl border border-dashed border-neutral-200 px-4 py-6 text-center text-sm text-neutral-500">
                                            {chatEmptyState}
                                        </div>
                                    )}
                                    {currentChat.map((message) => (
                                        <div
                                            key={message.id}
                                            className={`flex ${message.role === "user" ? "justify-end" : "justify-start"
                                                }`}
                                        >
                                            {message.role === "system" && (
                                                <div className="mr-2 mt-1 flex h-7 w-7 items-center justify-center rounded-full bg-neutral-100 text-neutral-500">
                                                    <FileText size={14} />
                                                </div>
                                            )}
                                            <div
                                                className={`max-w-[75%] text-sm ${message.role === "user"
                                                    ? "rounded-2xl bg-neutral-100 px-4 py-3 text-neutral-800"
                                                    : "text-neutral-700"
                                                    }`}
                                            >
                                                <p>{message.text}</p>
                                                <p className="mt-2 text-[11px] text-neutral-400">
                                                    {formatTime(message.timestamp)}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <div className="rounded-2xl border border-neutral-200 bg-white px-4 py-3 shadow-sm">
                                    <div className="flex items-center gap-3">
                                        <input
                                            value={chatInput}
                                            onChange={(event) => setChatInput(event.target.value)}
                                            onKeyDown={(event) => {
                                                if (event.key === "Enter") {
                                                    event.preventDefault();
                                                    handleSend();
                                                }
                                            }}
                                            disabled={!currentLecture || isChatLoading}
                                            className="flex-1 bg-transparent text-sm text-neutral-700 placeholder:text-neutral-400 focus:outline-none disabled:cursor-not-allowed disabled:text-neutral-400"
                                            placeholder={
                                                currentLecture
                                                    ? "Ask a question about this lecture..."
                                                    : "Select a lecture to start"
                                            }
                                        />
                                        <button
                                            onClick={handleSend}
                                            disabled={!currentLecture || isChatLoading}
                                            className="flex h-9 w-9 items-center justify-center rounded-full bg-accent-500 text-white shadow-sm transition hover:bg-accent-600 disabled:cursor-not-allowed disabled:bg-neutral-300"
                                        >
                                            <Send size={16} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </section>
                    </div>
                </main>
            </div>
        </div>
    );
}
