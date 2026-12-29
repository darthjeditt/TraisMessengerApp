/** Everyone you can talk to. A green dot means they are online now. */
const UserList = ({ users, selectedId, unread, onSelect }) => (
    <ul className="flex-grow overflow-y-auto p-3 space-y-2 scrollbar-thin scrollbar-thumb-blue-300 scrollbar-track-transparent">
        {users.length === 0 && (
            <li className="p-2 text-center text-gray-300">
                Nobody else has signed up yet.
            </li>
        )}
        {users.map((user) => (
            <li key={user._id}>
                <button
                    onClick={() => onSelect(user._id)}
                    aria-current={user._id === selectedId}
                    className={`flex w-full items-center gap-3 rounded-lg p-2 text-left font-semibold text-white transition ${
                        user._id === selectedId ? 'bg-blue-900' : 'hover:bg-white/10'
                    }`}
                >
                    <span
                        title={user.online ? 'Online' : 'Offline'}
                        className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                            user.online ? 'bg-green-400' : 'bg-gray-500'
                        }`}
                    />
                    <span className="truncate">{user.username}</span>
                    {unread.has(user._id) && (
                        <span className="ml-auto rounded-full bg-pink-500 px-2 text-xs">
                            new
                        </span>
                    )}
                </button>
            </li>
        ))}
    </ul>
);

export default UserList;
