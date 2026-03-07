import { useState, useCallback } from "react";

export const useCategoriesForm = (createOrUpdate) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [formData, setFormData] = useState({});
    const [formErrors, setErrors] = useState({});
    const [selectedItem, setSelectedItem] = useState(null);

    const handleAction = async (e) => {
        if (e) e.preventDefault();
        setErrors({});
        
        const result = await createOrUpdate("categories", editMode, editMode ? selectedItem?.id : null, formData);
        
        if (result && result.success) {
            setIsModalOpen(false);
            setFormData({});
            setSelectedItem(null);
        } else if (result && result.errors) {
            setErrors(result.errors);
        }
    };

    const openCreateModal = useCallback(() => {
        setEditMode(false);
        setSelectedItem(null);
        setFormData({ name: "", description: "" });
        setErrors({});
        setIsModalOpen(true);
    }, []);

    const openEditModal = useCallback((item) => {
        setEditMode(true);
        setSelectedItem(item);
        setFormData({
            name: item.name || "",
            description: item.description || ""
        });
        setErrors({});
        setIsModalOpen(true);
    }, []);

    return {
        isModalOpen, setIsModalOpen, editMode, setEditMode,
        formData, setFormData, formErrors, setErrors, handleAction,
        openCreateModal, openEditModal, selectedItem, setSelectedItem
    };
};
