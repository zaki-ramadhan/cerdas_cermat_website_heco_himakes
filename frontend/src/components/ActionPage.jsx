import React from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui';
import StateScreen from '@/components/StateScreen';
import { participantMicroLabelClass } from '@/utils/participantTypography';

const ActionPage = ({ 
    icon: Icon, 
    iconColor = "text-zinc-600", 
    iconBg = "bg-zinc-50", 
    iconBorder = "border-zinc-200", 
    title, 
    message, 
    primaryAction, 
    secondaryAction, 
    footerText,
    children 
}) => {
    return (
        <StateScreen
            backgroundClassName="opacity-50"
            contentClassName="max-w-lg text-center"
            footer={footerText ? (
                <span className={`text-zinc-400 opacity-30 tracking-[0.3em] font-mono ${participantMicroLabelClass}`}>
                    {footerText}
                </span>
            ) : null}
        >
            <motion.div 
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.5 }}
                className="space-y-8"
            >
                {Icon && (
                    <div className={`mx-auto w-24 h-24 ${iconBg} ${iconBorder} border-2 rounded-3xl flex items-center justify-center shadow-sm rotate-2 hover:rotate-0 transition-transform duration-500`}>
                        <Icon className={`w-12 h-12 ${iconColor}`} strokeWidth={1.5} />
                    </div>
                )}

                <div className="space-y-4 px-4">
                    <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-zinc-800 leading-tight">
                        {title}
                    </h1>
                    <p className="text-zinc-500 font-medium text-sm md:text-base leading-relaxed max-w-md mx-auto">
                        {message}
                    </p>
                </div>

                {children}

                {(primaryAction || secondaryAction) && (
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full pt-2 px-8 sm:px-0">
                        {secondaryAction && (
                            <Button 
                                onClick={secondaryAction.onClick}
                                variant="secondary"
                                className="w-full sm:w-auto h-11 px-8 shadow-sm bg-white"
                                disabled={secondaryAction.disabled}
                            >
                                {secondaryAction.icon && <secondaryAction.icon className="mr-2 w-4 h-4" />}
                                {secondaryAction.label}
                            </Button>
                        )}
                        {primaryAction && (
                            <Button 
                                onClick={primaryAction.onClick}
                                className="w-full sm:w-auto h-11 px-8 shadow-md"
                                disabled={primaryAction.disabled}
                            >
                                {primaryAction.icon && <primaryAction.icon className="mr-2 w-4 h-4" />}
                                {primaryAction.label}
                            </Button>
                        )}
                    </div>
                )}
            </motion.div>
        </StateScreen>
    );
};

export default ActionPage;
