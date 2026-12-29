import { Navigate, Route, Routes } from 'react-router-dom';
import Home from './views/Home';
import Login from './views/auth/Login';
import Signup from './views/auth/Signup';
import { getToken } from './utils/api';

// Checked each time the page opens, not once when the app starts.
const LoggedInHome = () =>
    getToken() ? <Home /> : <Navigate to="/login" replace />;

// Main application component with route configurations
function App() {
    return (
        <div>
            <Routes>
                <Route path="/signup" element={<Signup />} />
                <Route path="/login" element={<Login />} />
                <Route path="/home" element={<LoggedInHome />} />
                {/* Anything else goes home, which sends you to log in if you need to */}
                <Route path="*" element={<Navigate to="/home" replace />} />
            </Routes>
        </div>
    );
}

export default App;
