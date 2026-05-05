import React from "react";
import { FormField } from "@/components/FormField";

export const AdminForm = ({ formData, setFormData, editMode, errors = {} }) => (
    <div className="space-y-4">
        <FormField
            label="Nama Lengkap"
            value={formData.name || ""}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            error={errors.name}
            required
        />
        <FormField
            label="Email Admin"
            type="email"
            value={formData.email || ""}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            error={errors.email}
            required
        />
        <FormField
            label="Password"
            type="password"
            value={formData.password || ""}
            placeholder="Minimal 8 karakter"
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            error={errors.password}
            required={!editMode}
            minLength={8}
        />
        {!editMode && (
            <p className="rounded-xl border border-blue-100 bg-blue-50 px-3 py-2 text-xs leading-relaxed text-blue-700">
                Akun yang dibuat dari form ini akan otomatis berperan sebagai <strong>Admin</strong> dan langsung aktif untuk login internal.
            </p>
        )}
    </div>
);

export default AdminForm;
