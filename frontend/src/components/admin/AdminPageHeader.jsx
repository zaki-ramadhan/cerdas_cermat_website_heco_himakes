import React from "react";
import { cn } from "@/utils/utils";

/**
 * Komponen Header standar untuk halaman Admin
 */
const AdminPageHeader = ({ title, description, children, className }) => {
	return (
		<div
			className={cn(
				"flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/60 pb-6",
				className,
			)}
		>
			<div>
				<h1 className="text-2xl md:text-3xl font-bold text-zinc-900 tracking-tight">
					{
						title
					}
				</h1>
				{description && (
					<p className="text-sm text-zinc-500 mt-1 font-medium">
						{
							description
						}
					</p>
				)}
			</div>
			{children && (
				<div className="flex items-center flex-wrap gap-3">
					{
						children
					}
				</div>
			)}
		</div>
	);
};

export default AdminPageHeader;
