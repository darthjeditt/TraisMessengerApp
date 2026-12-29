/** A circle with the user's initial. */
const Avatar = ({ name, className }) => (
    <div
        aria-hidden="true"
        className={`flex items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-blue-600 font-bold uppercase text-white ${className}`}
    >
        {name[0]}
    </div>
);

export default Avatar;
