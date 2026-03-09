import React from 'react';
import { cn, formatDateTime } from "@/utils/utils";
import TableTh from "@/components/admin/TableTh";
import TableTd from "@/components/admin/TableTd";
import TableActions from "@/components/admin/TableActions";
import TableSkeleton from "@/components/admin/TableSkeleton";

const CategoriesTable = ({
    data = [],
    isLoading = false,
    onDetail,
    onEdit,
    onDelete,
    onRestore,
    currentPage,
    itemsPerPage,
    isTrashMode
}) => {
    const columnCount = 6;

    return (
        <table className="w-full border-collapse">
            <thead>
                <tr className="border-b border-zinc-100">
                    <TableTh width="48px" className="px-2 text-zinc-400 font-bold">No</TableTh>
                    <TableTh align="left" minWidth="250px">Nama Kategori</TableTh>
                    <TableTh width="150px">Total Soal</TableTh>
                    <TableTh width="150px" tooltip="Rata-rata skor peserta per kategori">Rata-rata</TableTh>
                    <TableTh minWidth="180px">Waktu Dibuat</TableTh>
                    <TableTh width="150px">Aksi</TableTh>
                </tr>
            </thead>
            <tbody>
                {isLoading && data.length === 0 ? (
                    <TableSkeleton rows={itemsPerPage || 10} cols={columnCount} />
                ) : (
                    data.map((item, index) => {
                        return (
                            <tr
                                key={item.id}
                                className="transition-colors group text-zinc-700 border-b border-zinc-50 hover:bg-zinc-50/50"
                            >
                                <TableTd.Number 
                                    index={index} 
                                    currentPage={currentPage} 
                                    itemsPerPage={itemsPerPage} 
                                />

                                <TableTd>
                                    <div className="text-zinc-900 text-sm font-semibold">{item.name}</div>
                                </TableTd>

                                <TableTd align="center" className="font-semibold text-xs text-zinc-900">
                                    {item.questions_count} Soal
                                </TableTd>

                                <TableTd align="center" className="font-semibold text-zinc-600 text-xs">
                                    {Number(item.avg_score || 0).toFixed(1)}
                                </TableTd>

                                <TableTd align="center" className="text-xs text-zinc-500 font-medium whitespace-nowrap">
                                    {formatDateTime(item.created_at)}
                                </TableTd>

                                <TableTd align="center">
                                    <TableActions>
                                        {!isTrashMode ? (
                                            <>
                                                {onDetail && <TableActions.Detail onClick={() => onDetail(item)} />}
                                                {onEdit && <TableActions.Edit onClick={() => onEdit(item)} />}
                                                {onDelete && <TableActions.Delete onClick={() => onDelete(item.id)} />}
                                            </>
                                        ) : (
                                            <>
                                                {onRestore && <TableActions.Restore onClick={() => onRestore(item.id)} />}
                                            </>
                                        )}
                                    </TableActions>
                                </TableTd>
                            </tr>
                        );
                    })
                )}
            </tbody>
        </table>
    );
};

export default CategoriesTable;
