import { useState } from "react";

export const useConfirmDialog = () => {
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [confirmAction, setConfirmAction] = useState(null);
    const [confirmConfig, setConfirmConfig] = useState({
        title: "",
        message: "",
        type: "danger",
    });

    const askConfirmation = (action, config) => {
        setConfirmAction(() => action);
        setConfirmConfig(config);
        setIsConfirmOpen(true);
    };

    const handleConfirm = () => {
        setIsConfirmOpen(false);
        if (confirmAction) confirmAction();
    };

    const handleClose = () => {
        setIsConfirmOpen(false);
    };

    return {
        isConfirmOpen,
        confirmConfig,
        askConfirmation,
        handleConfirm,
        handleClose
    };
};
