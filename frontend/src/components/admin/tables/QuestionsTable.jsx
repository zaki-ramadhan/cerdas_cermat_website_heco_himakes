import React from 'react';
import { cn } from "@/utils/utils";
import { StatusBadge } from "@/components/StatusBadge";
import MathContent from "@/components/MathContent";
import TableTh from "@/components/admin/TableTh";
import TableTd from "@/components/admin/TableTd";
import TableActions from "@/components/admin/TableActions";
import TableSkeleton from "@/components/admin/TableSkeleton";

const QuestionsTable = ({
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
    const columnCount = 5;

    return (
        <table className="w-full border-collapse">
            <thead>
                <tr className="border-b border-zinc-100">
                    <TableTh width="48px" className="px-2 text-zinc-400 font-bold">No</TableTh>
                    <TableTh align="left" minWidth="400px">Pertanyaan</TableTh>
                    <TableTh width="180px">Kategori</TableTh>
                    <TableTh width="140px">Aksi</TableTh>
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

                                <TableTd className="font-semibold text-zinc-900">
                                    <div className="max-w-md md:max-w-lg lg:max-w-2xl xl:max-w-4xl line-clamp-2">
                                        <MathContent content={item.question_text} />
                                    </div>
                                </TableTd>

                                <TableTd align="center">
                                    <StatusBadge type="questions" category={item.category?.name} />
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

export default QuestionsTable;
