import React from 'react';
import ErrorLayout from '@/components/ErrorLayout';

const NotFound = ({ onClose }) => {
    return (
        <ErrorLayout 
            status={404} 
            title="Halaman tidak ditemukan" 
            message="Maaf, kami tidak dapat menemukan halaman yang Anda cari. Silakan kembali ke halaman sebelumnya atau dashboard utama." 
            onClose={onClose} 
        />
    );
};

export default NotFound;
