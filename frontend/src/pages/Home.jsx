import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router';

const Home = () => {
    const { user } = useAuth();

    return (
        <div className="flex flex-col items-center justify-center min-h-screen p-4 bg-gray-50">
            <h1 className="text-4xl font-bold text-blue-600 mb-4">Cerdas Cermat HeCo</h1>
            <p className="text-xl text-gray-600 mb-8 text-center max-w-2xl">
                Selamat datang di sistem ujian online nasional HeCo Himakes.
            </p>
            
            {user ? (
                <div className="bg-white p-6 rounded-xl shadow-md w-full max-w-md">
                    <p className="mb-4">Halo, <strong>{user.name}</strong>!</p>
                    {user.role === 'user' ? (
                        <Link to="/exam/prep" className="block w-full text-center bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition">
                            Masuk ke Ruang Ujian
                        </Link>
                    ) : (
                        <Link to="/admin" className="block w-full text-center bg-purple-600 text-white py-3 rounded-lg font-semibold hover:bg-purple-700 transition">
                            Admin Dashboard
                        </Link>
                    )}
                </div>
            ) : (
                <div className="flex gap-4">
                    <Link to="/login" className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Login</Link>
                    <Link to="/register" className="px-6 py-2 border border-blue-600 text-blue-600 rounded-lg hover:bg-blue-50">Register</Link>
                </div>
            )}
        </div>
    );
};

export default Home;
