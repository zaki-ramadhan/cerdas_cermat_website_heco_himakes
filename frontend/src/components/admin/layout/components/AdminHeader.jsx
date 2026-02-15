import React from "react";
import { Menu } from "lucide-react";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui";

import GlobalSearch from "./GlobalSearch";
import NotificationPanel from "./NotificationPanel";

const AdminHeader = ({
    searchProps,
    notifProps,
    onMobileMenuToggle
}) => {
    const navigate = useNavigate();

    return (
        <header className="h-16 border-b border-zinc-200 px-4 md:px-8 flex items-center justify-between bg-white shrink-0 z-40">
            <div className="flex items-center gap-4 flex-1">
                <button
                    onClick={() => navigate("/admin")}
                    className="flex items-center gap-3 active:scale-95 transition-transform cursor-pointer md:hidden"
                >
                    <img src="/LOGO HIMAKES.PNG" alt="Logo" className="w-8 h-8 object-contain" />
                </button>

                <GlobalSearch {...searchProps} />
            </div>

            <div className="flex items-center gap-2">
                <NotificationPanel {...notifProps} />

                <Button
                    variant="outline"
                    size="icon"
                    onClick={onMobileMenuToggle}
                    className="md:hidden"
                >
                    <Menu size={20} />
                </Button>
            </div>
        </header>
    );
};

export default AdminHeader;
