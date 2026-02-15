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
    </div>
);

export default AdminForm;
