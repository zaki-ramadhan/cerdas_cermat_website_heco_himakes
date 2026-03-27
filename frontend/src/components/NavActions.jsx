import React from 'react';
import { useNavigate } from 'react-router';
import { ArrowLeft, Home } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui';

const NavActions = ({
    status,
    onClose,
    backLabel = "Kembali",
    homeLabel = "Dashboard",
    homePath,
    showBack = true
}) => {
    const navigate = useNavigate();
    const { user } = useAuth();

    const handleBack = () => {
        if (onClose) onClose();
        const currentSearch = window.location.search;
        const currentPath = window.location.pathname;

        if (currentSearch) {
            navigate(currentPath, { replace: true });
        } else {
            navigate(-1);
        }
    };

    const handleGoPath = (path) => {
        if (onClose) onClose();
        navigate(path);
    };

    const getDashboardPath = () => {
        if (homePath) return homePath;
        if (!user) return '/';
        const isAdmin = user.role === 'admin' || user.role === 'super_admin' || user.role === 'superadmin';
        return isAdmin ? '/admin' : '/';
    };

    const isForbidden = status === 403;

    return (
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full pt-2 px-8 sm:px-0">
            {showBack && (
                <Button
                    onClick={handleBack}
                    variant="secondary"
                    className="w-full sm:w-auto h-11 px-8 text-sm font-medium bg-white shadow-sm"
                >
                    <ArrowLeft className="mr-2 w-4 h-4" />
                    {backLabel}
                </Button>
            )}

            {!isForbidden ? (
                <Button
                    onClick={() => handleGoPath(getDashboardPath())}
                    className="w-full sm:w-auto h-11 px-8 text-sm font-medium shadow-md"
                >
                    <Home className="mr-2 w-4 h-4" />
                    {homeLabel}
                </Button>
            ) : (
                <Button
                    onClick={() => handleGoPath('/')}
                    className="w-full sm:w-auto h-11 px-8 text-sm font-medium shadow-md"
                >
                    <Home className="mr-2 w-4 h-4" />
                    Halaman Utama
                </Button>
            )}
        </div>
    );
};

export default NavActions;
