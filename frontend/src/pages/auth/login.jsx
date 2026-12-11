import { FaRegEyeSlash } from "react-icons/fa";
import { FaRegEye } from "react-icons/fa";
import axios from "axios";
import axiosInstance from "../api/axiosInstance";


const Login = () => {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const handleLogin = async (e) => {
        e.preventDefault();

        try {
            const response = await axios.post(
                "/auth/login",
                { email, password }
            );
            console.log("Login successful:", response.data);
        } catch (error) {
            console.error("Login failed:", error.response?.data?.message || error.message)
        }
    }
    return (
        <main>
            <div>
                <form action="" onSubmit={handleLogin}>
                    <div>
                        <label htmlFor="email">Email</label>
                        <input type="email" name="email" id="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                    </div>
                    <div>
                        <label htmlFor="password">Password</label>
                        <input type="password" name="password" id="password" value={password} onChange={(e) => setPassword(e.target.value)} />
                        <div>{isHiddenPassword ? <FaRegEye /> : <FaRegEyeSlash />}</div>
                    </div>
                    <button type="submit">Log In</button>
                </form>
            </div>
        </main>
    )
}

export default Login;