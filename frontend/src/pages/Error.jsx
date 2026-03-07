import React from 'react';
import ErrorLayout from '@/components/ErrorLayout';

const ErrorPage = ({ status = 500, title, message, onClose }) => {
    const errorConfigs = {
        403: {
            title: title || 'Akses Terbatas',
            message: message || 'Maaf, Anda tidak memiliki izin untuk mengakses area ini. Silakan kembali ke halaman utama atau hubungi administrator jika Anda merasa ini adalah kesalahan.'
        },
        500: {
            title: title || 'Kesalahan Server',
            message: message || 'Terjadi gangguan pada server kami. Tim teknis sedang berusaha memperbaikinya segera. Silakan coba lagi beberapa saat lagi.'
        },
        default: {
            title: title || 'Terjadi Kesalahan',
            message: message || 'Maaf, sistem mengalami kendala yang tidak terduga. Silakan coba lagi beberapa saat lagi.'
        }
    };

    const config = errorConfigs[status] || errorConfigs.default;

    return (
        <ErrorLayout 
            status={status} 
            title={config.title} 
            message={config.message} 
            onClose={onClose} 
        />
    );
};

export default ErrorPage;
