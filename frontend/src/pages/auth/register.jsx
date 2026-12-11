import { FaRegEyeSlash } from "react-icons/fa";
import { FaRegEye } from "react-icons/fa";
import axios from "axios";
import axiosInstance from "../api/axiosInstance";


const Register = () => {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [isAccepted, setIsAccepted] = useState("");

    const handleRegister = async (e) => {
        e.preventDefault();

        try {
            const response = await axios.post(
                "/auth/register",
                { name, password }
            );
            console.log("Registration successful:", response.data);
        } catch (error) {
            console.error("Registration failed:", error.response?.data?.message || error.message)
        }
    }
    return (
        <main>
            <div>
                <form action="" onSubmit={handleRegister}>
                    <div>
                        <label htmlFor="name">Name</label>
                        <input type="text" name="name" id="name" value={name} onChange={(e) => setName(e.target.value)} />
                    </div>
                    <div>
                        <label htmlFor="email">Email</label>
                        <input type="email" name="email" id="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                    </div>
                    <div>
                        <label htmlFor="phone">Phone Number</label>
                        <input type="tel" name="phone" id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
                    </div>
                    <div>
                        <label htmlFor="password">Password</label>
                        <input type="password" name="password" id="password" value={password} onChange={(e) => setPassword(e.target.value)} />
                        <div>{isHiddenPassword ? <FaRegEye /> : <FaRegEyeSlash />}</div>
                    </div>
                    <div>
                        <label htmlFor="confirmPassword">Confirm Password</label>
                        <input type="text" name="confirmPassword" id="confirmPassword" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
                        <div>{isHiddenPassword ? <FaRegEye /> : <FaRegEyeSlash />}</div>
                    </div>
                    <div>
                        <input type="checkbox" name="acceptTerm" id="acceptTerm" checked={isAccepted} onChange={(e) => setIsAccepted(e.target.checked)} />
                    </div>
                    <button type="submit" className="border-none w-full text-white">Register</button>
                </form>
            </div>
        </main>
    )
}

export default Register;