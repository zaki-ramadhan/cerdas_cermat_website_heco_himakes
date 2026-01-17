import React from 'react';
import { Link } from 'react-router';

import { Card, CardHeader, CardContent, CardFooter } from '@/components/ui';

const AuthLayout = ({ 
    children, 
    title, 
    subtitle, 
    footerText, 
    footerLink, 
    footerLinkText,
    maxWidth = "400px" 
}) => {
    return (
        <div className="flex items-center justify-center min-h-screen bg-zinc-50 p-4">
            <Card className="w-full" style={{ maxWidth }}>
                <CardHeader className="text-center pb-2">
                    <div className="flex justify-center mb-4">
                        <img src="/LOGO HIMAKES.PNG" alt="Logo" className="w-16 h-16 object-contain" />
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight text-zinc-800">{title}</h1>
                    <p className="text-sm text-zinc-500">{subtitle}</p>
                </CardHeader>
                <CardContent>
                    {children}
                </CardContent>
                <CardFooter className="justify-center">
                    <p className="text-sm text-zinc-600">
                        {footerText}{' '}
                        <Link to={footerLink} className="text-zinc-800 font-semibold hover:underline">
                            {footerLinkText}
                        </Link>
                    </p>
                </CardFooter>
            </Card>
        </div>
    );
};

export default AuthLayout;
