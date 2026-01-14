import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import { Users, BookOpen, Key, Activity, BarChart3, Settings } from 'lucide-react';

const AdminDashboard = () => {
    const [stats, setStats] = useState({
        total_participants: 0,
        active_exams: 0,
        completed_exams: 0,
        total_questions: 0
    });
    const [loading, setLoading] = useState(true);

    const fetchStats = async () => {
        try {
            const response = await api.get('/admin/stats');
            setStats(response.data);
        } catch (error) {
            console.error('Failed to fetch stats', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStats();
    }, []);

    const StatCard = ({ title, value, icon: Icon, color }) => (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-4">
                <div className={`p-3 rounded-xl ${color}`}>
                    <Icon size={24} className="text-white" />
                </div>
            </div>
            <p className="text-sm font-medium text-gray-500">{title}</p>
            <h3 className="text-2xl font-bold text-gray-800">{value}</h3>
        </div>
    );

    return (
        <div className="min-h-screen bg-gray-50 flex">
            {/* Sidebar */}
            <aside className="w-64 bg-white border-r hidden md:flex flex-col">
                <div className="p-6 border-b">
                    <h1 className="font-bold text-xl text-blue-600">Admin Panel</h1>
                </div>
                <nav className="flex-1 p-4 space-y-2">
                    <a href="#" className="flex items-center gap-3 p-3 rounded-lg bg-blue-50 text-blue-600 font-medium">
                        <BarChart3 size={20} /> Dashboard
                    </a>
                    <a href="#" className="flex items-center gap-3 p-3 rounded-lg text-gray-600 hover:bg-gray-50 transition">
                        <Users size={20} /> Participants
                    </a>
                    <a href="#" className="flex items-center gap-3 p-3 rounded-lg text-gray-600 hover:bg-gray-50 transition">
                        <BookOpen size={20} /> Questions
                    </a>
                    <a href="#" className="flex items-center gap-3 p-3 rounded-lg text-gray-600 hover:bg-gray-50 transition">
                        <Key size={20} /> Access Codes
                    </a>
                </nav>
            </aside>

            {/* Main Content */}
            <main className="flex-1 p-8 overflow-auto">
                <header className="flex justify-between items-center mb-8">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-800">Dashboard Overview</h2>
                        <p className="text-gray-500">Monitoring real-time aktivitas ujian.</p>
                    </div>
                    <div className="flex items-center gap-4">
                        <button onClick={fetchStats} className="bg-white border p-2 rounded-lg hover:bg-gray-50 transition">
                            <Activity size={20} className="text-gray-400" />
                        </button>
                    </div>
                </header>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    <StatCard title="Total Peserta" value={stats.total_participants} icon={Users} color="bg-blue-500" />
                    <StatCard title="Ujian Berjalan" value={stats.active_exams} icon={Activity} color="bg-amber-500" />
                    <StatCard title="Ujian Selesai" value={stats.completed_exams} icon={BookOpen} color="bg-green-500" />
                    <StatCard title="Total Soal" value={stats.total_questions} icon={Settings} color="bg-purple-500" />
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
                    <h3 className="font-bold text-lg mb-6">Aktivitas Terbaru</h3>
                    <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                        <BarChart3 size={48} className="mb-4 opacity-20" />
                        <p>Belum ada aktivitas yang tercatat hari ini.</p>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default AdminDashboard;
