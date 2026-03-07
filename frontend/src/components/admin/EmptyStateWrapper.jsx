import React from 'react';
import { cn } from "@/utils/utils";

const EmptyStateWrapper = ({ children, className }) => {
    const isEmpty = children === null || children === undefined || children === "" || children === "-";

    if (isEmpty) {
        return (
            <div className={cn("w-full text-center text-zinc-600 font-medium", className)}>
                -
            </div>
        );
    }

    return <div className={className}>{children}</div>;
};

export default EmptyStateWrapper;
