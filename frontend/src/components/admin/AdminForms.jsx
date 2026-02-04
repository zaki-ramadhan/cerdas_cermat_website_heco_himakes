import React, { useState, useEffect, useRef } from "react";
import ReactQuill from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";
import {
	Copy,
	Check,
	Zap,
	ChevronDown,
	ChevronUp,
	History,
	Search,
	X,
	Inbox,
	Lightbulb,
} from "lucide-react";

import { FormField } from "@/components/FormField";
import { cn, renderMath, sanitizeHtml } from "@/utils/utils";
import MathContent from "@/components/MathContent";

/**
 * Komponen Panduan Penulisan Rumus Matematika
 * Sticky position dengan fitur scroll-to-top cerdas dan Pencarian
 */
const MathGuide = ({ onCopy }) => {
	const [isOpen, setIsOpen] = useState(false);
	const [copiedCode, setCopiedCode] = useState(null);
	const [searchTerm, setSearchTerm] = useState(""); // State pencarian
	const guideRef = useRef(null);

	const handleCopy = (code, label) => {
		navigator.clipboard.writeText(
			code,
		);
		setCopiedCode(code);
		if (onCopy)
			onCopy(
				{
					code,
					label,
				},
			);
		setTimeout(
			() =>
				setCopiedCode(
					null,
				),
			1500,
		);
	};

	const handleToggle = () => {
		if (guideRef.current) {
			const rect =
				guideRef.current.getBoundingClientRect();
			if (
				rect.top <=
				25
			) {
				const offsetTop =
					guideRef
						.current
						.offsetTop -
					20;
				window.scrollTo(
					{
						top: offsetTop,
						behavior: "smooth",
					},
				);
				if (
					!isOpen
				)
					setIsOpen(
						true,
					);
				return;
			}
		}
		setIsOpen(!isOpen);
	};

	const formulas = [
		{
			code: "$\\frac{a}{b}$",
			label: "Pecahan (a per b)",
		},
		{
			code: "$\\sqrt{x}$",
			label: "Akar Kuadrat",
		},
		{
			code: "$x^{y}$",
			label: "Pangkat (x pangkat y)",
		},
		{
			code: "$x_{i}$",
			label: "Indeks Bawah (Subscript)",
		},
		{
			code: "$\\int_{a}^{b}$",
			label: "Integral Tentu",
		},
		{
			code: "$\\sum_{i=1}^{n}$",
			label: "Sigma (Penjumlahan)",
		},
		{
			code: "$\\lim_{x \\to \\infty}$",
			label: "Limit Tak Hingga",
		},
		{
			code: "$\\sin(x)$",
			label: "Sinus (Trigonometri)",
		},
		{
			code: "$\\cos(x)$",
			label: "Cosinus",
		},
		{
			code: "$\\tan(x)$",
			label: "Tangen",
		},
		{
			code: "$\\log(x)$",
			label: "Logaritma",
		},
		{
			code: "$\\pi$",
			label: "Simbol Pi (π)",
		},
		{
			code: "$\\alpha$",
			label: "Simbol Alpha (α)",
		},
		{
			code: "$\\beta$",
			label: "Simbol Beta (β)",
		},
		{
			code: "$\\le$",
			label: "Kurang dari sama dengan (≤)",
		},
		{
			code: "$\\ge$",
			label: "Lebih dari sama dengan (≥)",
		},
		{
			code: "$\\pm$",
			label: "Simbol Plus Minus (±)",
		},
		{
			code: "$\\times$",
			label: "Simbol Perkalian (×)",
		},
		{
			code: "$\\div$",
			label: "Simbol Pembagian (÷)",
		},
	];

	// Filter rumus berdasarkan pencarian
	const filteredFormulas = formulas.filter(
		(f) =>
			f.label
				.toLowerCase()
				.includes(
					searchTerm.toLowerCase(),
				) ||
			f.code
				.toLowerCase()
				.includes(
					searchTerm.toLowerCase(),
				),
	);

	return (
		<div
			ref={
				guideRef
			}
			className="mt-6 border border-zinc-200 rounded-xl overflow-hidden bg-white shadow-sm transition-all sticky top-4 z-40"
		>
			{/* Header: Judul & Input Pencarian */}
			<div className="bg-zinc-50 px-5 py-4 border-b border-zinc-200">
				<div
					onClick={
						handleToggle
					}
					className="flex items-center justify-between cursor-pointer select-none mb-3"
				>
					<div className="flex items-center gap-2">
						<h4 className="text-sm font-medium text-zinc-900">
							Bantuan
							Penulisan
							Rumus
						</h4>
						<span className="text-[10px] sm:text-xs bg-zinc-200 text-zinc-600 px-1.5 py-0.5 rounded font-bold">
							{isOpen
								? "Sembunyikan"
								: "Tampilkan"}
						</span>
					</div>
					<div className="text-zinc-400">
						{isOpen ? (
							<ChevronUp
								size={
									18
								}
							/>
						) : (
							<ChevronDown
								size={
									18
								}
							/>
						)}
					</div>
				</div>

				{/* Search Bar Permanen */}
				<div className="relative group/search">
					<Search
						className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within/search:text-zinc-600 transition-colors"
						size={
							16
						}
					/>
					<input
						type="text"
						placeholder="Cari rumus (misal: akar, pecahan)..."
						className="w-full bg-white border border-zinc-200 rounded-lg py-2.5 pl-10 pr-9 text-sm font-medium focus:outline-none focus:border-zinc-400 focus:ring-2 focus:ring-zinc-100 transition-all placeholder:text-zinc-400"
						value={
							searchTerm
						}
						onChange={(
							e,
						) => {
							setSearchTerm(
								e
									.target
									.value,
							);
							if (
								!isOpen &&
								e
									.target
									.value
							)
								setIsOpen(
									true,
								);
						}}
						onClick={(
							e,
						) =>
							e.stopPropagation()
						}
					/>
					{searchTerm && (
						<button
							onClick={(
								e,
							) => {
								e.stopPropagation();
								setSearchTerm(
									"",
								);
							}}
							className="absolute right-2 top-1/2 -translate-y-1/2 p-1 hover:bg-zinc-100 rounded-full text-zinc-400 hover:text-zinc-600 transition-all"
						>
							<X
								size={
									14
								}
							/>
						</button>
					)}
				</div>
			</div>

			{/* Isi Panduan (Collapsible) */}
			{isOpen && (
				<div className="animate-in slide-in-from-top-2 duration-200">
					<div className="px-5 py-3 bg-blue-50/50 border-b border-blue-100 text-xs text-blue-800 font-medium flex items-center gap-2">
						<Lightbulb
							size={
								16
							}
							className="text-blue-600"
						/>{" "}
						Variabel
						(a,
						b,
						x,
						y)
						dapat
						diganti
						angka.
						Langsung
						tempel
						di
						editor.
					</div>

					<div className="divide-y divide-zinc-100 max-h-[300px] overflow-y-auto custom-scrollbar">
						{filteredFormulas.length >
						0 ? (
							filteredFormulas.map(
								(
									item,
									idx,
								) => {
									const isCopied =
										copiedCode ===
										item.code;
									return (
										<div
											key={
												idx
											}
											onClick={() =>
												handleCopy(
													item.code,
													item.label,
												)
											}
											className={cn(
												"flex items-center justify-between px-6 py-4 transition-all cursor-pointer group",
												isCopied
													? "bg-green-50"
													: "hover:bg-zinc-100",
											)}
										>
											<div className="flex flex-col gap-1.5">
												<span
													className={cn(
														"text-sm font-medium transition-colors",
														isCopied
															? "text-green-700"
															: "text-zinc-700",
													)}
												>
													{
														item.label
													}
												</span>
												<div className="flex items-center gap-2">
													<code
														className={cn(
															"text-sm font-mono px-2 py-0.5 rounded border transition-all",
															isCopied
																? "bg-green-100 border-green-200 text-green-800"
																: "bg-white border-zinc-200 text-zinc-600 group-hover:border-zinc-300",
														)}
													>
														{
															item.code
														}
													</code>
												</div>
											</div>

											<div className="flex items-center gap-3">
												<div className="px-2 py-1 rounded-md border border-zinc-200 bg-zinc-50 text-zinc-700 text-sm">
													<MathContent
														content={
															item.code
														}
														className="text-sm text-zinc-700 [&_p]:m-0"
													/>
												</div>
												{isCopied ? (
													<div className="flex items-center gap-1.5 text-green-600 font-bold text-xs uppercase tracking-wider">
														<Check
															size={
																14
															}
														/>{" "}
														Tersalin
													</div>
												) : (
													<div className="opacity-0 group-hover:opacity-100 flex items-center gap-1.5 text-zinc-400 text-xs uppercase tracking-wider font-bold transition-all">
														<Copy
															size={
																14
															}
														/>{" "}
														Salin
													</div>
												)}
											</div>
										</div>
									);
								},
							)
						) : (
							<div className="p-12 flex flex-col items-center justify-center text-center animate-in fade-in zoom-in-95 duration-300">
								<div className="w-16 h-16 bg-zinc-50 rounded-full flex items-center justify-center mb-4 border border-zinc-100">
									<Inbox className="w-8 h-8 text-zinc-200" />
								</div>
								<h5 className="text-sm font-bold text-zinc-900 mb-1">
									Rumus
									Tidak
									Ditemukan
								</h5>
								<p className="text-xs text-zinc-500 max-w-[200px] leading-relaxed">
									Tidak
									ada
									hasil
									untuk
									kata
									kunci{" "}
									<span className="text-zinc-900 font-bold">
										"
										{
											searchTerm
										}
										"
									</span>
									.
									Coba
									gunakan
									kata
									kunci
									lain.
								</p>
								<button
									onClick={() =>
										setSearchTerm(
											"",
										)
									}
									className="mt-4 text-[10px] sm:text-xs font-bold text-blue-600 uppercase tracking-widest hover:underline"
								>
									Bersihkan
									Pencarian
								</button>
							</div>
						)}
					</div>
				</div>
			)}
		</div>
	);
};

export const AdminForm = ({ formData, setFormData, editMode, errors = {} }) => (
	<div className="space-y-4">
		<FormField
			label="Nama Lengkap"
			value={
				formData.name ||
				""
			}
			onChange={(
				e,
			) =>
				setFormData(
					{
						...formData,
						name: e
							.target
							.value,
					},
				)
			}
			error={
				errors.name
			}
			required
		/>
		<FormField
			label="Email Admin"
			type="email"
			value={
				formData.email ||
				""
			}
			onChange={(
				e,
			) =>
				setFormData(
					{
						...formData,
						email: e
							.target
							.value,
					},
				)
			}
			error={
				errors.email
			}
			required
		/>
		<FormField
			label="Password"
			type="password"
			value={
				formData.password ||
				""
			}
			placeholder="Minimal 8 karakter"
			onChange={(
				e,
			) =>
				setFormData(
					{
						...formData,
						password: e
							.target
							.value,
					},
				)
			}
			error={
				errors.password
			}
			required={
				!editMode
			}
			minLength={
				8
			}
		/>
	</div>
);

export const CategoryForm = ({ formData, setFormData, errors = {} }) => (
	<div className="space-y-4">
		<FormField
			label="Nama Kategori"
			value={
				formData.name ||
				""
			}
			placeholder="Misal: Ilmu Kesehatan"
			onChange={(
				e,
			) =>
				setFormData(
					{
						...formData,
						name: e
							.target
							.value,
					},
				)
			}
			error={
				errors.name
			}
			required
		/>
		<div className="space-y-2">
			<label className="text-sm font-medium leading-none text-zinc-700 block mb-2">
				Deskripsi
				Kategori
				(Opsional)
			</label>
			<textarea
				value={
					formData.description ||
					""
				}
				placeholder="Penjelasan singkat mengenai kategori ini..."
				className={cn(
					"w-full bg-white border rounded-xl p-4 text-sm focus:ring-2 focus:ring-zinc-950 outline-none transition-all shadow-sm min-h-[100px] resize-none",
					errors.description
						? "border-red-500"
						: "border-zinc-200",
				)}
				onChange={(
					e,
				) =>
					setFormData(
						{
							...formData,
							description: e
								.target
								.value,
						},
					)
				}
			/>
			{errors.description && (
				<p className="text-xs text-red-600 font-bold">
					{
						errors
							.description[0]
					}
				</p>
			)}
		</div>
	</div>
);

export const QuestionForm = ({
	formData,
	setFormData,
	categories,
	editMode,
	errors = {},
}) => {
	const [lastCopied, setLastCopied] = useState(null);

	useEffect(() => {
		if (
			!formData.options ||
			formData
				.options
				.length ===
				0
		) {
			const initialOptions =
				[
					{
						option_text: "",
						is_correct: true,
					},
					{
						option_text: "",
						is_correct: false,
					},
					{
						option_text: "",
						is_correct: false,
					},
					{
						option_text: "",
						is_correct: false,
					},
				];
			setFormData(
				(
					prev,
				) => ({
					...prev,
					options:
						prev.options &&
						prev
							.options
							.length >
							0
							? prev.options
							: initialOptions,
				}),
			);
		}
	}, [formData.options, setFormData]);

	useEffect(() => {
		if (
			formData.points ==
			null
		) {
			setFormData(
				(
					prev,
				) => ({
					...prev,
					points: 1,
				}),
			);
		}
	}, [formData.points, setFormData]);

	const handleOptionChange = (index, value) => {
		const newOptions = [
			...(formData.options ||
				[]),
		];
		if (!newOptions[index]) {
			newOptions[
				index
			] =
				{
					option_text: "",
					is_correct: false,
				};
		}
		newOptions[
			index
		].option_text = value;
		setFormData({
			...formData,
			options: newOptions,
		});
	};

	const handleToggleCorrect = (index) => {
		const newOptions = (
			formData.options ||
			[]
		).map((opt, i) => ({
			...opt,
			is_correct:
				i ===
				index,
		}));
		setFormData({
			...formData,
			options: newOptions,
		});
	};

	// Konfigurasi Toolbar Lengkap untuk Soal Utama
	const mainQuillModules = {
		toolbar: [
			[
				{
					header: [
						1,
						2,
						3,
						false,
					],
				},
			],
			[
				"bold",
				"italic",
				"underline",
				"strike",
			],
			[
				{
					list: "ordered",
				},
				{
					list: "bullet",
				},
			],
		],
	};

	// Konfigurasi Toolbar untuk Pilihan Jawaban (Sedikit lebih ringkas tapi tetap lengkap)
	const optionQuillModules = {
		toolbar: [
			[
				"bold",
				"italic",
				"underline",
				"strike",
			],
			[
				{
					list: "ordered",
				},
				{
					list: "bullet",
				},
			],
		],
	};

	return (
		<div className="space-y-6">
			{/* Bagian Atas: Kategori */}
			<div className="grid grid-cols-1 gap-4">
				<div className="space-y-2">
					<label
						className={cn(
							"text-sm font-medium leading-none mb-2 block transition-colors",
							errors.category_id
								? "text-red-600"
								: "text-zinc-700",
						)}
					>
						Kategori
						Soal
						<span className="text-red-500 ml-1">
							*
						</span>
					</label>
					<select
						value={
							formData.category_id ||
							""
						}
						className={cn(
							"w-full bg-white border rounded-xl h-11 px-4 text-sm focus:ring-2 focus:ring-zinc-950 outline-none transition-all shadow-sm",
							errors.category_id
								? "border-red-500"
								: "border-zinc-200",
						)}
						onChange={(
							e,
						) =>
							setFormData(
								{
									...formData,
									category_id: e
										.target
										.value,
								},
							)
						}
						required
					>
						<option value="">
							Pilih
							Kategori
						</option>
						{categories.map(
							(
								c,
							) => (
								<option
									key={
										c.id
									}
									value={
										c.id
									}
								>
									{
										c.name
									}
								</option>
							),
						)}
					</select>
					{errors.category_id && (
						<p className="text-xs text-red-600 font-bold">
							{
								errors
									.category_id[0]
							}
						</p>
					)}
				</div>
			</div>

			<div className="space-y-2">
				<label
					className={cn(
						"text-sm font-medium leading-none mb-2 block transition-colors",
						errors.question_text
							? "text-red-600"
							: "text-zinc-700",
					)}
				>
					Isi
					Pertanyaan
				</label>
				<style>{`
                    .ql-container { border-bottom-left-radius: 0.75rem; border-bottom-right-radius: 0.75rem; border-color: #e4e4e7 !important; }
                    .ql-toolbar { border-top-left-radius: 0.75rem; border-top-right-radius: 0.75rem; border-color: #e4e4e7 !important; background: #fafafa; }
                    .ql-editor { min-height: 180px; font-size: 15px; line-height: 1.6; }
                    .opt-editor .ql-editor { min-height: 100px; font-size: 14px; padding: 12px; }
                    .ql-snow.ql-toolbar button:hover, .ql-snow .ql-toolbar button:hover { color: #18181b; }
                `}</style>

				<div
					className={cn(
						"rounded-xl overflow-hidden shadow-sm relative z-20",
						errors.question_text
							? "ring-2 ring-red-100"
							: "",
					)}
				>
					<ReactQuill
						theme="snow"
						value={
							formData.question_text ||
							""
						}
						onChange={(
							content,
						) =>
							setFormData(
								{
									...formData,
									question_text: content,
								},
							)
						}
						modules={
							mainQuillModules
						}
						placeholder="Tulis soal, buat daftar, atau masukkan rumus matematika..."
						className="bg-white"
					/>
				</div>
				<MathGuide
					onCopy={
						setLastCopied
					}
				/>
			</div>

			<div className="space-y-4 pt-4 border-t border-zinc-100">
				<label
					className={cn(
						"text-xs font-black uppercase tracking-[0.1em] text-zinc-400 mb-2 block",
						errors.options
							? "text-red-600"
							: "",
					)}
				>
					Pilihan
					Jawaban
				</label>

				<div className="space-y-6">
					{(
						formData.options ||
						[]
					)
						.slice(
							0,
							4,
						)
						.map(
							(
								opt,
								index,
							) => (
								<div
									key={`opt-${index}`}
									className={cn(
										"p-5 rounded-2xl border transition-all shadow-sm",
										opt.is_correct
											? "border-emerald-200 bg-emerald-50/20"
											: "border-zinc-100 bg-white",
									)}
								>
									<div className="flex items-center justify-between mb-4">
										<div className="flex items-center gap-3">
											<div
												className={cn(
													"w-8 h-8 rounded-lg flex items-center justify-center text-sm font-black border",
													opt.is_correct
														? "bg-emerald-600 text-white border-emerald-600 shadow-sm shadow-emerald-200"
														: "bg-zinc-50 text-zinc-400 border-zinc-200",
												)}
											>
												{String.fromCharCode(
													65 +
														index,
												)}
											</div>
											<span className="text-xs font-bold text-zinc-500 uppercase">
												Opsi
												Jawaban{" "}
												{String.fromCharCode(
													65 +
														index,
												)}
											</span>
										</div>
										<button
											type="button"
											onClick={() =>
												handleToggleCorrect(
													index,
												)
											}
											className={cn(
												"px-3 py-1.5 rounded-lg text-[10px] sm:text-xs font-black uppercase transition-all border cursor-pointer active:scale-95",
												opt.is_correct
													? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
													: "bg-white text-zinc-400 border-zinc-200 hover:border-zinc-400 hover:text-zinc-600 hover:bg-zinc-50",
											)}
										>
											{opt.is_correct
												? "✓ Kunci Jawaban"
												: "Set Sebagai Kunci"}
										</button>
									</div>
									<div
										className={cn(
											"rounded-xl overflow-hidden opt-editor border relative z-20",
											errors[
												`options.${index}.option_text`
											]
												? "border-red-500 ring-2 ring-red-100"
												: "border-zinc-200",
										)}
									>
										<ReactQuill
											theme="snow"
											value={
												opt.option_text ||
												""
											}
											onChange={(
												val,
											) =>
												handleOptionChange(
													index,
													val,
												)
											}
											modules={
												optionQuillModules
											}
											placeholder={`Ketik pilihan jawaban ${String.fromCharCode(65 + index)}...`}
											className="bg-white"
										/>
									</div>
									{errors[
										`options.${index}.option_text`
									] && (
										<p className="text-[10px] sm:text-xs text-red-600 font-bold mt-2">
											{
												errors[
													`options.${index}.option_text`
												][0]
											}
										</p>
									)}
								</div>
							),
						)}
				</div>
			</div>
		</div>
	);
};

export const AccessCodeForm = ({ formData, setFormData, errors = {} }) => {
	const isManuallyActive =
		!formData.expires_at ||
		new Date(
			formData.expires_at,
		) > new Date();

	const handleStatusChange = (isActive) => {
		if (isActive) {
			const nextWeek =
				new Date();
			nextWeek.setDate(
				nextWeek.getDate() +
					7,
			);
			setFormData(
				{
					...formData,
					expires_at: nextWeek
						.toISOString()
						.slice(
							0,
							16,
						),
				},
			);
		} else {
			const yesterday =
				new Date();
			yesterday.setDate(
				yesterday.getDate() -
					1,
			);
			setFormData(
				{
					...formData,
					expires_at: yesterday
						.toISOString()
						.slice(
							0,
							16,
						),
				},
			);
		}
	};

	return (
		<div className="space-y-4">
			<div className="bg-zinc-50 p-3 rounded-lg border border-zinc-200 flex items-center justify-between">
				<span className="text-sm font-bold text-zinc-700">
					Status
					Validitas
				</span>
				<div className="flex items-center gap-2">
					<button
						type="button"
						onClick={() =>
							handleStatusChange(
								true,
							)
						}
						className={cn(
							"px-3 py-1.5 text-xs font-bold rounded-md border",
							isManuallyActive
								? "bg-green-100 text-green-700 border-green-200"
								: "bg-white text-zinc-400 border-zinc-200",
						)}
					>
						Aktif
					</button>
					<button
						type="button"
						onClick={() =>
							handleStatusChange(
								false,
							)
						}
						className={cn(
							"px-3 py-1.5 text-xs font-bold rounded-md border",
							!isManuallyActive
								? "bg-red-100 text-red-700 border-red-200"
								: "bg-white text-zinc-400 border-zinc-200",
						)}
					>
						Nonaktif
					</button>
				</div>
			</div>

			<FormField
				label="Kode Akses"
				value={
					formData.code ||
					""
				}
				className="font-mono uppercase tracking-widest h-11"
				placeholder="TOKEN-2026"
				onChange={(
					e,
				) =>
					setFormData(
						{
							...formData,
							code: e.target.value.toUpperCase(),
						},
					)
				}
				error={
					errors.code
				}
				required
			/>
			<div className="grid grid-cols-1 gap-4">
				<FormField
					label="Durasi (Menit)"
					type="number"
					value={
						formData.duration ||
						60
					}
					min="1"
					max="1440"
					onChange={(
						e,
					) =>
						setFormData(
							{
								...formData,
								duration: e
									.target
									.value,
							},
						)
					}
					error={
						errors.duration
					}
					required
					className="h-11"
				/>
				<FormField
					label="Limit Penggunaan"
					type="number"
					value={
						formData.usage_limit ||
						0
					}
					min="0"
					max="10000"
					placeholder="0 = Tak terbatas"
					onChange={(
						e,
					) =>
						setFormData(
							{
								...formData,
								usage_limit: e
									.target
									.value,
							},
						)
					}
					error={
						errors.usage_limit
					}
					required
					className="h-11"
				/>
			</div>
			<div className="grid grid-cols-1 gap-4">
				<FormField
					label="Mulai Berlaku"
					type="datetime-local"
					value={
						formData.start_at ||
						""
					}
					onChange={(
						e,
					) =>
						setFormData(
							{
								...formData,
								start_at: e
									.target
									.value,
							},
						)
					}
					error={
						errors.start_at
					}
					className="h-11"
				/>
				<FormField
					label="Berakhir"
					type="datetime-local"
					value={
						formData.expires_at ||
						""
					}
					onChange={(
						e,
					) =>
						setFormData(
							{
								...formData,
								expires_at: e
									.target
									.value,
							},
						)
					}
					error={
						errors.expires_at
					}
					disabled={
						!isManuallyActive
					}
					className="h-11"
				/>
			</div>
		</div>
	);
};
