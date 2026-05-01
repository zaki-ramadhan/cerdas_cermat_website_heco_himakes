import React from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import { Button } from '@/components/ui';

const isDev = import.meta.env.DEV;

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        console.error("Uncaught error:", error, errorInfo);
    }

    handleReset = () => {
        window.location.reload();
    };

    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
                    <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-slate-200 p-8 text-center">
                        <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
                            <AlertTriangle className="w-8 h-8 text-red-500" />
                        </div>
                        
                        <h1 className="text-xl font-bold text-slate-800 mb-2">Terjadi Kesalahan Sistem</h1>
                        <p className="text-slate-500 text-sm mb-8 leading-relaxed">
                            Aplikasi mengalami kendala teknis mendadak. Jangan panik, data jawaban Anda biasanya aman karena tersimpan otomatis di server.
                        </p>

                        <div className="space-y-3">
                            <Button 
                                onClick={this.handleReset}
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white gap-2"
                            >
                                <RefreshCw className="w-4 h-4" /> Muat Ulang Halaman
                            </Button>
                            
                            <Button 
                                variant="outline" 
                                onClick={() => window.location.href = '/'}
                                className="w-full gap-2"
                            >
                                <Home className="w-4 h-4" /> Kembali ke Beranda
                            </Button>
                        </div>

                        {isDev && (
                            <div className="mt-8 p-4 bg-slate-900 rounded-lg text-left overflow-auto max-h-40">
                                <p className="text-pink-400 text-[10px] font-mono whitespace-pre-wrap">
                                    {this.state.error?.toString()}
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
