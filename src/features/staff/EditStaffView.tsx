'use client';

import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import { useMutation, useQueries } from "@tanstack/react-query";
import { StaffActionService } from "./services";
import Fallback from "@/components/fallbackQuery/Fallback";
import EditStaffSkeleton from "./components/EditStaffSkeleton";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import Select from "@/components/form/select/Select";
import Button from "@/components/ui/button/Button";
import Avatar from "@/components/ui/avatar/Avatar";
import Badge from "@/components/ui/badge/Badge";
import { ROLE_CATALOG, ROUTES_LINKS, STATUS_CATALOG } from "@/utils/constants";
import { getPermissionsCatalog } from "@/utils/systemCatalogs";
import StaffScheduleEditor from "./components/StaffScheduleEditor";
import Link from "next/link";
import {
    User,
    UserRound,
    Phone,
    MapPin,
    Building2,
    Building,
    Map,
    Hash,
    Globe,
    Save,
    ArrowLeft,
    Mail,
    Shield,
    ShieldCheck,
    KeyRound,
    Briefcase,
    EyeIcon,
    EyeClosedIcon,
    Loader2,
    Calendar,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AddUpdateStaffData, AddUpdateStaffDefault, AddUpdateStaffSchema } from "./schemas/AddUpdateStaffSchema";
import { useEffect, useState } from "react";
import { useUserStore } from "@/store/useUserStore";
import { HeadquartersActionService } from "../headquarters/services";
import MultiSelect from "@/components/form/select/MultiSelect";
import Radio from "@/components/form/input/Radio";
import Alert from "@/components/ui/alert/Alert";
import { useRouter } from "next/navigation";
import { mockDelay } from "@/utils/fakeData";
import { getDateInfo } from "@/utils/dates";
import AddOrEditStaff from "./components/AddOrEditStaff";

interface Props {
    idStaff: string | undefined; // id del personal... se manda desde app/admin/staff/[id]/page.tsx
    isNewStaff?: boolean;
}


// COMPONENTE.................

const EditStaffView = ({ idStaff, isNewStaff = false }: Props) => {


    // RENDER PRINCIPAL
    return (
        <div className="max-h-[calc(100dvh-8rem)] flex flex-col min-h-0  overflow-hidden">
            {/* Breadcrumb */}
            <div className="shrink-0">
                <PageBreadcrumb pageTitle={isNewStaff ? 'Creación de nuevo personal' : 'Edición de personal'} />
            </div>

            {/* Área con scroll */}
            <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar mt-3 sm:mt-6 pr-1">
                <AddOrEditStaff idStaff={idStaff} isNewStaff={isNewStaff} />
            </div >


        </div >
    );
};

export default EditStaffView;