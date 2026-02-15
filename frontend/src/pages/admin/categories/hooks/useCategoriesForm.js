import { useState } from "react";

export const useCategoriesForm = (createOrUpdate) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [formData, setFormData] = useState({});
    const [formErrors, setErrors] = useState({});

    const handleAction = async (e, selectedItem) => {
        e.preventDefault();
        setErrors({});
        const result = await createOrUpdate("categories", editMode, editMode ? selectedItem?.id : null, formData);
        if (result.success) {
            setIsModalOpen(false);
            setFormData({});
        } else if (result.errors) {
            setErrors(result.errors);
        }
    };

    return {
        isModalOpen, setIsModalOpen, editMode, setEditMode,
        formData, setFormData, formErrors, setErrors, handleAction
    };
};
