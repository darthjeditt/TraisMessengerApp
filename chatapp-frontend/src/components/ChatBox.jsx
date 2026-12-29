import { useEffect, useRef, useState } from 'react';
import { sendMessage } from '../utils/api';

/** One conversation. New messages arrive through the `messages` prop. */
const ChatBox = ({ me, other, messages }) => {
    const [draft, setDraft] = useState('');
    const [error, setError] = useState('');
    const bottom = useRef(null);

    useEffect(() => {
        bottom.current?.scrollIntoView();
    }, [messages]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!draft.trim()) return;
        try {
            // The server sends the saved message back over the live connection.
            await sendMessage(draft, other._id);
            setDraft('');
            setError('');
        } catch (problem) {
            setError(problem.message);
        }
    };

    return (
        <section className="flex min-h-0 flex-grow flex-col bg-black/40">
            <h2 className="border-b border-white/10 p-3 font-semibold text-white">
                {other.username}
            </h2>
            <ol className="flex-grow overflow-y-auto p-4 space-y-2 scrollbar-thin scrollbar-thumb-blue-300 scrollbar-track-transparent">
                {messages.length === 0 && (
                    <li className="text-center text-gray-300">
                        No messages yet. Say hi!
                    </li>
                )}
                {messages.map((message) => {
                    const mine = message.sender === me._id;
                    return (
                        <li
                            key={message._id}
                            className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                        >
                            <div
                                className={`max-w-[80%] rounded-2xl px-4 py-2 text-white ${
                                    mine ? 'bg-blue-600' : 'bg-gray-700'
                                }`}
                            >
                                <p className="whitespace-pre-wrap break-words">
                                    {message.content}
                                </p>
                                <time className="text-xs text-gray-200">
                                    {new Date(message.timestamp).toLocaleString()}
                                </time>
                            </div>
                        </li>
                    );
                })}
                <li ref={bottom} />
            </ol>
            <form onSubmit={handleSubmit} className="p-4">
                {error && (
                    <p role="alert" className="mb-2 text-red-300">
                        {error}
                    </p>
                )}
                <div className="flex overflow-hidden rounded-lg border-2 border-gray-600">
                    <input
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        maxLength={2000}
                        aria-label="Message"
                        placeholder="Type a message..."
                        className="min-w-0 flex-grow bg-transparent p-2 text-white placeholder-gray-400 focus:outline-none"
                    />
                    <button className="bg-blue-600 px-4 text-white transition hover:bg-blue-700">
                        Send
                    </button>
                </div>
            </form>
        </section>
    );
};

export default ChatBox;
