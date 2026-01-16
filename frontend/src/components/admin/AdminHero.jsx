import React from 'react';
import { Mail, ShieldCheck, Calendar, Clock } from 'lucide-react';
import { Badge } from '../ui';

const AdminHero = ({ user }) => {
    // Simulasi data tambahan (bisa diganti dengan data asli dari backend nanti)
    const today = new Date().toLocaleDateString('id-ID', { 
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
    });

    return (
        <div className="bg-white border border-zinc-200 rounded-2xl p-8 mb-8 shadow-sm relative overflow-hidden">
            {/* Dekorasi Background Halus */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-zinc-50 rounded-full -mr-32 -mt-32 opacity-50 pointer-events-none" />
            
            <div className="flex flex-col md:flex-row items-center md:items-start gap-8 relative z-10">
                {/* Large Avatar */}
                <div className="relative">
                    <div className="w-28 h-28 rounded-full border-4 border-white shadow-xl overflow-hidden bg-zinc-100">
                        <img 
                            src={user?.avatar || `https://ui-avatars.com/api/?name=${user?.name}&background=random&size=200`} 
                            className="w-full h-full object-cover" 
                            alt="Admin Profile" 
                        />
                    </div>
                    <div className="absolute bottom-1 right-1 w-6 h-6 bg-green-500 border-4 border-white rounded-full shadow-sm" />
                </div>

                {/* Information */}
                <div className="flex-1 text-center md:text-left">
                    <div className="flex flex-col md:flex-row md:items-center gap-3 mb-4">
                        <h2 className="text-3xl font-extrabold text-zinc-900 tracking-tight">
                            {user?.name}
                        </h2>
                        <Badge variant="success" className="w-fit mx-auto md:mx-0 px-3 py-1 text-[10px] font-bold uppercase tracking-wider">
                            {user?.role?.replace('_', ' ')} Active
                        </Badge>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-y-4 gap-x-12 mt-6 border-t border-zinc-100 pt-6">
                        <div className="space-y-1">
                            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Email Address</p>
                            <div className="flex items-center justify-center md:justify-start gap-2 text-zinc-600 font-semibold text-sm">
                                <Mail size={14} className="text-zinc-400" />
                                {user?.email}
                            </div>
                        </div>
                        
                        <div className="space-y-1">
                            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">System Status</p>
                            <div className="flex items-center justify-center md:justify-start gap-2 text-zinc-600 font-semibold text-sm">
                                <ShieldCheck size={14} className="text-green-500" />
                                Terverifikasi & Aman
                            </div>
                        </div>

                        <div className="space-y-1">
                            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Current Session</p>
                            <div className="flex items-center justify-center md:justify-start gap-2 text-zinc-600 font-semibold text-sm">
                                <Calendar size={14} className="text-zinc-400" />
                                {today}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminHero;
