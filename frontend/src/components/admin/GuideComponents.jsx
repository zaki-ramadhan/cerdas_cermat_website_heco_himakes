import React from "react";
import { SquareArrowOutUpRight } from "lucide-react";
import { cn } from "@/utils/utils";

/**
 * Komponen link internal untuk panduan admin
 */
export const PageLink = ({ label, to, navigate }) => (
	<button
		onClick={() => navigate(to)}
		className="group inline-flex items-center gap-0.5 text-zinc-900 font-semibold hover:underline underline-offset-4 decoration-zinc-900 cursor-pointer"
	>
		Halaman {label}
		<SquareArrowOutUpRight
			size={
				11
			}
			className="text-zinc-400 group-hover:text-zinc-900 transition-colors ml-0.5"
		/>
	</button>
);

/**
 * Komponen label UI (seperti tampilan tombol) untuk panduan admin
 */
export const UIButton = ({ children, className, icon: Icon }) => (
	<span
		className={cn(
			"inline-flex items-center gap-1.5 px-1.5 py-0.5 bg-zinc-100 border border-zinc-200 rounded text-[11px] font-semibold text-zinc-700 uppercase tracking-tight mx-0.5 shadow-sm whitespace-nowrap",
			className,
		)}
	>
		{Icon && <Icon size={12} className="opacity-80" />}
		{children}
	</span>
);

/**
 * Komponen satu tahapan dalam alur kerja
 */
export const WorkflowStage = ({
	number,
	title,
	icon: Icon,
	color,
	children,
}) => {
	const colorClasses = {
		blue: "bg-blue-50 ring-blue-100 text-blue-600",
		amber: "bg-amber-50 ring-amber-100 text-amber-600",
		emerald: "bg-emerald-50 ring-emerald-100 text-emerald-600",
	};

	return (
		<div className="relative flex flex-col gap-4">
			<div
				className={cn(
					"w-12 h-12 aspect-square mx-auto rounded-full border-4 border-white ring-2 flex items-center justify-center z-10 shadow-sm",
					colorClasses[
						color
					],
				)}
			>
				<Icon
					size={
						20
					}
				/>
			</div>
			<div className="flex flex-col h-full text-center md:text-left">
				<h3 className="font-semibold text-zinc-800 text-base mb-4 flex items-center justify-center">
					{
						number
					}
					.{" "}
					{
						title
					}
				</h3>
				<ul className="text-sm text-zinc-600 space-y-4 leading-loose">
					{
						children
					}
				</ul>
			</div>
		</div>
	);
};
