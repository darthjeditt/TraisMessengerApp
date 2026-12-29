import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ChatBox from '../components/ChatBox';
import CurrentUser from '../components/CurrentUser';
import Header from '../components/Header';
import UserList from '../components/UserList';
import {
    connectLive,
    fetchChatHistory,
    fetchUsers,
    getCurrentUser,
    logout
} from '../utils/api';

const Home = () => {
    const navigate = useNavigate();
    const [me, setMe] = useState(null);
    const [users, setUsers] = useState([]);
    const [selectedId, setSelectedId] = useState(null);
    const [messages, setMessages] = useState([]);
    const [unread, setUnread] = useState(new Set());
    const [error, setError] = useState('');
    const openId = useRef(null); // lets the live handlers see the open conversation

    const leave = useCallback(() => {
        logout();
        navigate('/login', { replace: true });
    }, [navigate]);

    const handleProblem = useCallback(
        (problem) =>
            problem.status === 401 ? leave() : setError(problem.message),
        [leave]
    );

    const openChat = useCallback(
        async (userId) => {
            openId.current = userId;
            setSelectedId(userId);
            setUnread((ids) => new Set([...ids].filter((id) => id !== userId)));
            try {
                const history = await fetchChatHistory(userId);
                // Ignore a slow reply if another conversation was opened meanwhile.
                if (openId.current === userId) setMessages(history);
            } catch (problem) {
                handleProblem(problem);
            }
        },
        [handleProblem]
    );

    useEffect(() => {
        const live = connectLive();

        // Runs again after a dropped connection, so nothing sent meanwhile is missed.
        live.on('connect', async () => {
            try {
                const [user, everyone] = await Promise.all([
                    getCurrentUser(),
                    fetchUsers()
                ]);
                setMe(user);
                setUsers(everyone);
                setError('');
                if (openId.current) openChat(openId.current);
            } catch (problem) {
                handleProblem(problem);
            }
        });
        live.on('connect_error', ({ message }) =>
            message === 'Please log in.'
                ? leave()
                : setError("Can't reach the server. Trying again...")
        );
        live.on('message', (message) => {
            const { sender, receiver } = message;
            if ([sender, receiver].includes(openId.current)) {
                setMessages((all) =>
                    all.some((m) => m._id === message._id) ? all : [...all, message]
                );
            } else {
                setUnread((ids) => new Set(ids).add(sender));
            }
        });
        live.on('status', ({ userId, online }) =>
            setUsers((all) => {
                // Somebody new has signed up since the list was loaded.
                if (online && !all.some((u) => u._id === userId)) {
                    fetchUsers().then(setUsers).catch(handleProblem);
                }
                return all.map((u) => (u._id === userId ? { ...u, online } : u));
            })
        );
        return () => live.disconnect();
    }, [handleProblem, leave, openChat]);

    const other = users.find((u) => u._id === selectedId);

    return (
        <main className="flex h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-800 md:p-6">
            <div className="flex h-full w-full max-w-6xl flex-col overflow-hidden shadow-2xl md:rounded-xl">
                <Header />
                {error && (
                    <p role="alert" className="bg-red-900 p-2 text-center text-white">
                        {error}
                    </p>
                )}
                <div className="flex min-h-0 flex-grow flex-col md:flex-row">
                    <aside className="flex max-h-[40%] flex-col bg-black/30 md:max-h-none md:w-64">
                        <UserList
                            users={users}
                            selectedId={selectedId}
                            unread={unread}
                            onSelect={openChat}
                        />
                        {me && <CurrentUser user={me} onLogout={leave} />}
                    </aside>
                    {me && other ? (
                        <ChatBox key={selectedId} me={me} other={other} messages={messages} />
                    ) : (
                        <p className="flex flex-grow items-center justify-center bg-black/40 text-gray-300">
                            Pick someone to start chatting.
                        </p>
                    )}
                </div>
            </div>
        </main>
    );
};

export default Home;
