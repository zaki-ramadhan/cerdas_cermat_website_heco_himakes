import { useState, useCallback } from "react";
import { toast } from "react-toastify";

export const useQuestionsForm = (createOrUpdate) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [formData, setFormData] = useState({});
    const [formErrors, setFormErrors] = useState({});
    const [selectedItem, setSelectedItem] = useState(null);

    const isHtmlEmpty = (html) => {
        if (!html) return true;
        const doc = new DOMParser().parseFromString(html, "text/html");
        let text = doc.body.textContent || "";
        text = text.replace(/[\u200B-\u200D\uFEFF]/g, "").replace(/\u00A0/g, " ");
        return text.trim().length === 0 && !doc.body.querySelector("img");
    };

    const handleFormSubmit = async (e) => {
        if (e) e.preventDefault();
        setFormErrors({});

        const errors = {};
        if (isHtmlEmpty(formData.question_text)) errors.question_text = ["Isi pertanyaan wajib diisi."];
        if (!formData.options || !Array.isArray(formData.options) || formData.options.length < 4) {
            errors.options = ["Soal harus memiliki 4 opsi jawaban."];
        } else {
            let hasCorrectAnswer = false;
            formData.options.forEach((opt, idx) => {
                if (isHtmlEmpty(opt.option_text)) errors[`options.${idx}.option_text`] = ["Opsi ini tidak boleh kosong."];
                if (opt.is_correct) hasCorrectAnswer = true;
            });
            if (!hasCorrectAnswer) errors.options = ["Harap tentukan satu kunci jawaban."];
        }

        if (Object.keys(errors).length > 0) {
            setFormErrors(errors);
            toast.error("Mohon lengkapi data soal dengan benar.");
            return;
        }

        const result = await createOrUpdate("questions", editMode, selectedItem?.id, formData);
        
        if (result && result.success) {
            setIsModalOpen(false);
            setFormData({});
            setSelectedItem(null);
        } else if (result && result.errors) {
            setFormErrors(result.errors);
        }
    };

    const openCreateModal = useCallback(() => {
        setEditMode(false);
        setSelectedItem(null);
        setFormData({
            question_text: "",
            category_id: "",
            points: 1,
            options: [
                { option_text: "", is_correct: true },
                { option_text: "", is_correct: false },
                { option_text: "", is_correct: false },
                { option_text: "", is_correct: false }
            ]
        });
        setFormErrors({});
        setIsModalOpen(true);
    }, []);

    const openEditModal = useCallback((item) => {
        setEditMode(true);
        setSelectedItem(item);
        setFormData({
            ...item,
            category_id: item.category_id?.toString() || ""
        });
        setFormErrors({});
        setIsModalOpen(true);
    }, []);

    return {
        isModalOpen, setIsModalOpen, editMode, setEditMode,
        formData, setFormData, formErrors, setFormErrors,
        selectedItem, setSelectedItem, handleFormSubmit,
        openCreateModal, openEditModal
    };
};
