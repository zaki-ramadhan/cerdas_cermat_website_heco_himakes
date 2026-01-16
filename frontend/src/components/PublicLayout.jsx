import React from 'react';

const PublicLayout = ({ children, className = "" }) => {
    return (
        <div className={`min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 relative ${className}`}>
            {/* Subtle Grid Background */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none"></div>
            
            <div className="z-10 w-full flex flex-col items-center justify-center">
                {children}
            </div>
        </div>
    );
};

export default PublicLayout;
