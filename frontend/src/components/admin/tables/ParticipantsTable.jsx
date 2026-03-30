import React from 'react';
import TableTh from "@/components/admin/TableTh";
import TableSkeleton from "@/components/admin/TableSkeleton";
import ParticipantBaseRow from "./shared/ParticipantBaseRow";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDateTime } from "@/utils/utils";

const ParticipantsTable = ({
    data = [],
    isLoading = false,
    onDetail,
    onDelete,
    onRestore,
    currentPage,
    itemsPerPage,
    isTrashMode
}) => {
    const columnCount = 7;

    const extraColumns = [
        (item) => <StatusBadge type="participants" status={item.email_verified_at ? 'verified' : 'unverified'} />,
        (item) => <StatusBadge type="exam" status={item.latest_exam_attempt?.status} />,
    ];

    return (
        <table className="w-full border-collapse">
            <thead>
                <tr className="border-b border-zinc-100">
                    <TableTh width="60px">No</TableTh>
                    <TableTh align="left" minWidth="200px">Nama Peserta</TableTh>
                    <TableTh align="left" minWidth="220px">Email</TableTh>
                    <TableTh width="150px">Akun</TableTh>
                    <TableTh width="150px">Status Ujian</TableTh>
                    <TableTh width="180px">Waktu Daftar</TableTh>
                    <TableTh width="120px">Aksi</TableTh>
                </tr>
            </thead>
            <tbody>
                {isLoading && data.length === 0 ? (
                    <TableSkeleton rows={itemsPerPage || 10} cols={columnCount} />
                ) : (
                    data.map((item, index) => (
                        <ParticipantBaseRow
                            key={item.id}
                            item={item}
                            index={index}
                            currentPage={currentPage}
                            itemsPerPage={itemsPerPage}
                            onDetail={onDetail}
                            onDelete={onDelete}
                            onRestore={onRestore}
                            isTrashMode={isTrashMode}
                            extraColumns={[
                                ...extraColumns,
                                (item) => <span className="text-xs text-zinc-500 font-medium">{item.email_verified_at ? formatDateTime(item.email_verified_at) : "Belum Verifikasi"}</span>
                            ]}
                        />
                    ))
                )}
            </tbody>
        </table>
    );
};

export default ParticipantsTable;
