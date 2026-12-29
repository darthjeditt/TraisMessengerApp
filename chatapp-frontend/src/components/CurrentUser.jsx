import Avatar from './Avatar';

/** Who you are logged in as, and the way out. */
const CurrentUser = ({ user, onLogout }) => (
    <div className="flex items-center gap-3 bg-black/30 p-3 text-white">
        <Avatar name={user.username} className="h-10 w-10 shrink-0" />
        <div className="min-w-0 flex-grow">
            <p className="truncate font-semibold">{user.username}</p>
            <p className="truncate text-xs text-gray-300">{user.email}</p>
        </div>
        <button onClick={onLogout} className="shrink-0 text-sm underline hover:text-blue-200">
            Log out
        </button>
    </div>
);

export default CurrentUser;
