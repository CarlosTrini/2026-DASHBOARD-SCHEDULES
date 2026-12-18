'use client';

import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
    Loader2,
    Plus,
    Save,
    Tag,
    User,
    UserPlus,
    X,
} from "lucide-react";

import type { Client } from "@/types/systemTypes";
import { ClientsActionService } from "../services";
import { HeadquartersActionService } from "../../headquarters/services";
import {
    AddUpdateClientData,
    AddUpdateClientDefault,
    AddUpdateClientSchema,
} from "../schemas/AddUpdateClientSchema";
import { useUserStore } from "@/store/useUserStore";
import { useHeadquarterStore } from "@/store/useHeadquarterStore";
import { STATUS_CLIENT_CATALOG } from "@/utils/systemCatalogs";

import { Modal } from "@/components/ui/modal";
import Input from "@/components/form/input/InputField";
import TextArea from "@/components/form/input/TextArea";
import Label from "@/components/form/Label";
import Select from "@/components/form/select/Select";
import ErrorMsgInput from "@/components/form/ErrorMsgInput";
import Button from "@/components/ui/button/Button";
import Badge from "@/components/ui/badge/Badge";
import Checkbox from "@/components/form/input/Checkbox";

interface Props {
    isOpen: boolean;
    onClose: () => void;
    clientToEdit?: Client | null;
    onSuccessFeedback?: (message: string) => void;
    onErrorFeedback?: (message: string) => void;
}

const AddOrEditClientModal: React.FC<Props> = ({
    isOpen,
    onClose,
    clientToEdit = null,
    onSuccessFeedback,
    onErrorFeedback,
}) => {
    const isEditMode = Boolean(clientToEdit?.id);

    // STATES
    const [phoneAsWhatsapp, setPhoneAsWhatsapp] = useState(false);
    const [step, setStep] = useState(1);

    // STORES & QUERY CLIENT
    const { userInfo } = useUserStore();
    const { currentHeadquarter } = useHeadquarterStore();
    const queryClient = useQueryClient();

    // QUERY SEDES PARA SELECT
    const { data: headquartersList = [] } = useQuery({
        queryKey: ["clients-modal-headquarters", userInfo?.idOrganization],
        queryFn: () =>
            HeadquartersActionService.getAllHqByIdOrg(userInfo?.idOrganization || ""),
        enabled: isOpen && Boolean(userInfo?.idOrganization),
    });

    // STATE LOCAL PARA TAGS
    const [tagInput, setTagInput] = useState("");

    // FORM
    const {
        register,
        handleSubmit,
        reset,
        watch,
        getValues,
        setValue,
        formState: { errors },
    } = useForm<AddUpdateClientData>({
        resolver: zodResolver(AddUpdateClientSchema),
        defaultValues: AddUpdateClientDefault,
    });

    // MUTATIONS
    const { mutate: saveClient, isPending: isSaving } = useMutation({
        mutationKey: [isEditMode ? "update-client" : "create-client"],
        mutationFn: async (data: AddUpdateClientData) => {
            if (isEditMode) {
                return ClientsActionService.updateClient(data);
            }
            return ClientsActionService.createClient(data);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["clients-table"] });
            queryClient.invalidateQueries({ queryKey: ["clients-metrics"] });
            if (clientToEdit?.id) {
                queryClient.invalidateQueries({ queryKey: ["client-detail", clientToEdit.id] });
            }
            onSuccessFeedback?.(
                isEditMode
                    ? "Cliente actualizado correctamente"
                    : "Cliente registrado correctamente"
            );
            onClose();
        },
        onError: (err: Error) => {
            onErrorFeedback?.(err.message || "Ocurrió un error al guardar el cliente");
        },
    });

    // HANDLERS TAGS
    const handleAddTag = () => {
        const clean = tagInput.trim();
        if (!clean) return;
        if (!currentTags.includes(clean)) {
            setValue("tags", [...currentTags, clean], { shouldDirty: true });
        }
        setTagInput("");
    };

    const handleRemoveTag = (tagToRemove: string) => {
        setValue(
            "tags",
            currentTags.filter((t) => t !== tagToRemove),
            { shouldDirty: true }
        );
    };

    const onSubmit = (data: AddUpdateClientData) => {
        const payload: AddUpdateClientData = {
            ...data,
            id: isEditMode ? data.id : undefined,
            idOrganization: userInfo?.idOrganization,
            preferredHeadquarterId: data.preferredHeadquarterId || undefined,
            email: data.email || undefined,
            whatsapp: data.whatsapp || undefined,
            birthDate: data.birthDate || undefined,
            notes: data.notes || undefined,
        };
        saveClient(payload);
    };

    const hqOptions = headquartersList.map((hq) => ({
        value: hq.id,
        label: hq.name,
    }));

    const handleCloseModal = () => {
        onClose();
        setStep(1);
        reset();
    }


    // EFFECT Y WATCHS
    const currentTags = watch("tags") || [];
    const watchPhone = watch("phone") || "";

    // Sincronizar valores al abrir modal
    useEffect(() => {
        if (!isOpen) return;

        if (clientToEdit) {
            reset({
                id: clientToEdit.id,
                preferredHeadquarterId: clientToEdit.preferredHeadquarterId || "",
                name: clientToEdit.name,
                lastName: clientToEdit.lastName,
                email: clientToEdit.email || "",
                phone: clientToEdit.phone,
                whatsapp: clientToEdit.whatsapp || "",
                birthDate: clientToEdit.birthDate || "",
                tags: clientToEdit.tags || [],
                notes: clientToEdit.notes || "",
                status: clientToEdit.status,
                createdAt: clientToEdit.createdAt,
                updatedAt: clientToEdit.updatedAt,
            });
        } else {
            reset({
                ...AddUpdateClientDefault,
                preferredHeadquarterId: currentHeadquarter?.id || "",
            });
        }
        setStep(1)
        setPhoneAsWhatsapp(false);
        setTagInput("");
    }, [isOpen, clientToEdit, reset, userInfo?.idOrganization, currentHeadquarter?.id]);

    return (
        <Modal
            isOpen={isOpen}
            onClose={handleCloseModal}
            className="max-w-2xl max-h-[90vh] overflow-y-auto custom-scrollbar"
            title={
                <div className="flex items-center gap-2.5">
                    <div className="flex size-9 items-center justify-center rounded-xl bg-brand/15 text-brand dark:text-brand-light">
                        {isEditMode ? <User className="size-4" /> : <UserPlus className="size-4" />}
                    </div>
                    <div>
                        <h3 className="text-base font-bold text-gray-dark dark:text-light-accent">
                            {isEditMode ? "Editar Cliente" : "Nuevo Cliente"}
                        </h3>
                        <p className="text-xs font-normal system-text-theme-light-gray">
                            {isEditMode
                                ? "Actualiza la información general y preferencias del cliente"
                                : "Registra un nuevo cliente en la cartera de la organización"}
                        </p>
                    </div>
                </div>
            }
        >
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">

                <div className="flex overflow-hidden ">
                    {/* STEP ONE--- INFO DEL CLIENTE/PACIENTE PERSONAL */}
                    {/* Nombre y Apellido */}
                    <section
                        className={`space-y-4 min-w-full transition-all duration-300 ease-in-out ${step === 2 ? '-translate-x-full opacity-0' : 'translate-x-0 opacity-100'}`}>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <Label htmlFor="client-name">Nombre *</Label>
                                <Input
                                    id="client-name"
                                    type="text"
                                    placeholder="Ej. Ana"
                                    {...register("name")}
                                    error={Boolean(errors.name)}
                                />
                                {errors.name && <ErrorMsgInput message={errors.name.message || ""} />}
                            </div>

                            <div>
                                <Label htmlFor="client-lastName">Apellido *</Label>
                                <Input
                                    id="client-lastName"
                                    type="text"
                                    placeholder="Ej. Gómez"
                                    {...register("lastName")}
                                    error={Boolean(errors.lastName)}
                                />
                                {errors.lastName && <ErrorMsgInput message={errors.lastName.message || ""} />}
                            </div>
                        </div>

                        {/*  Teléfono y whatsapp */}
                        <div>
                            <div className="grid grid-cols-2 gap-4">

                                {/* teléfono */}
                                <div>
                                    <Label htmlFor="client-phone">Teléfono *</Label>
                                    <div>

                                        <Input
                                            id="client-phone"
                                            type="text"
                                            placeholder="+52 55 1234 5678"
                                            {...register("phone")}
                                            onChange={(e) => {
                                                const phoneNumber = e.target.value;
                                                setValue("phone", phoneNumber, { shouldDirty: true });

                                                if (phoneAsWhatsapp) {
                                                    setValue("whatsapp", phoneNumber, { shouldDirty: true });
                                                    // si se vacía el input phone y es igual que whatsapp quitamos el check
                                                    if (!phoneNumber || phoneNumber.trim() === '') setPhoneAsWhatsapp(false);
                                                }

                                            }}
                                            error={Boolean(errors.phone)}
                                        />

                                    </div>
                                    {errors.phone && <ErrorMsgInput message={errors.phone.message || ""} />}
                                </div>

                                {/* whatsapp */}
                                <div>
                                    <Label htmlFor="client-whatsapp">WhatsApp (opcional)</Label>
                                    <Input
                                        id="client-whatsapp"
                                        type="text"
                                        placeholder="5215512345678"
                                        {...register("whatsapp")}
                                        error={!!errors.whatsapp}
                                    />
                                    {errors.whatsapp && <ErrorMsgInput message={errors.whatsapp.message || ""} />}

                                </div>
                            </div>
                            {/* check */}
                            <div className={`${!watchPhone ? 'hidden' : 'flex'} items-center mt-1.5`}>
                                <Checkbox
                                    id="client-phone-as-whatsapp"
                                    // disabled={!getValues("phone")}
                                    checked={phoneAsWhatsapp}
                                    onChange={(e) => {
                                        const phone = getValues("phone");
                                        setPhoneAsWhatsapp(e.target.checked)
                                        if (e.target.checked && phone) {
                                            setValue("whatsapp", phone, { shouldDirty: true });
                                        } else {
                                            setValue("whatsapp", "", { shouldDirty: true });
                                        }
                                    }}
                                    className={`size-5! ${!getValues("phone") ? 'cursor-not-allowed!' : ''}`}
                                />
                                <Label htmlFor="client-phone-as-whatsapp" className="text-xs ml-1 mt-1 italic system-text-theme-muted!">¿Es el mismo para WhatsApp?</Label>
                            </div>
                        </div>

                        {/* Fecha de nacimiento y correo */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">


                            <div>
                                <Label htmlFor="client-email">Correo electrónico</Label>
                                <Input
                                    id="client-email"
                                    type="email"
                                    placeholder="cliente@correo.com"
                                    {...register("email")}
                                    error={Boolean(errors.email)}
                                />
                                {errors.email && <ErrorMsgInput message={errors.email.message || ""} />}
                            </div>

                            <div>
                                <Label htmlFor="client-birthDate">Fecha de nacimiento</Label>
                                <Input
                                    id="client-birthDate"
                                    type="date"
                                    {...register("birthDate")}
                                />
                            </div>
                        </div>

                    </section>

                    {/* STEP TWO--- INFO DEL CLIENTE/PACIENTE EN LA SEDE */}

                    <section className={`space-y-4 min-w-full transition-all duration-300 ease-in-out ${step === 1 ? 'translate-x-full opacity-0' : '-translate-x-full opacity-100'}`}>
                        {/* Sede preferida y Estatus */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <Label htmlFor="client-hq">Sede preferida</Label>
                                <Select
                                    id="client-hq"
                                    options={hqOptions}
                                    placeholder="Selecciona una sede"
                                    {...register("preferredHeadquarterId")}
                                />
                            </div>

                            <div>
                                <Label htmlFor="client-status">Estatus *</Label>
                                <Select
                                    id="client-status"
                                    options={STATUS_CLIENT_CATALOG}
                                    placeholder="Selecciona un estatus"
                                    {...register("status")}
                                    defaultValue={getValues('status')}
                                />
                                {errors.status && <ErrorMsgInput message={errors.status.message || ""} />}
                            </div>
                        </div>

                        {/* Etiquetas rápidas (Tags) */}
                        <div>
                            <Label htmlFor="client-tags">Etiquetas rápidas

                                <span className="block text-xs system-text-theme-muted! italic">Puedes tener tus tags: VIP, frecuente, etc. Sirven para filtrar  también</span>
                            </Label>
                            <div className="flex items-center gap-2">
                                <Input
                                    id="client-tags"
                                    type="text"
                                    value={tagInput}
                                    onChange={(e) => setTagInput(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                            e.preventDefault();
                                            handleAddTag();
                                        }
                                    }}
                                    placeholder="Ej. VIP, Frecuente, Preferente..."
                                />
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={handleAddTag}
                                    className="shrink-0 h-11"
                                >
                                    <Plus className="size-4" />
                                    Agregar
                                </Button>
                            </div>

                            {currentTags.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 mt-2">
                                    {currentTags.map((tag) => (
                                        <Badge
                                            key={tag}
                                            color="primary"
                                            variant="light"
                                            size="xs"
                                            dot={false}
                                            startIcon={<Tag className="size-2.5" />}
                                        >
                                            <span className="inline-flex items-center gap-1">
                                                {tag}
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveTag(tag)}
                                                    className="hover:text-error transition-colors cursor-pointer"
                                                    aria-label={`Quitar etiqueta ${tag}`}
                                                >
                                                    <X className="size-3" />
                                                </button>
                                            </span>
                                        </Badge>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Notas generales */}
                        <div>
                            <Label htmlFor="client-notes">Notas y observaciones</Label>
                            <TextArea
                                id="client-notes"
                                rows={3}
                                placeholder="Preferencias de horario, referencias u observaciones generales..."
                                {...register("notes")}
                            />
                        </div>
                    </section>

                </div>
                <div className="flex gap-2">
                    <Button color="primary" variant={step === 1 ? "solid" : "outline"} size="xs" type="button" onClick={() => setStep(1)}>
                        Informacion Personal (1)
                    </Button>
                    <Button color="primary" variant={step === 2 ? "solid" : "outline"} size="xs" type="button" onClick={() => setStep(2)}>
                        Informacion en Sede (2)
                    </Button>

                </div>


                {/* Footer acciones */}
                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-gray/15 dark:border-white/10">
                    <Button type="button" variant="outline" size="sm" onClick={handleCloseModal}>
                        Cancelar
                    </Button>
                    <Button type="submit" size="sm" disabled={isSaving}>
                        {isSaving ? (
                            <>
                                <Loader2 className="size-4 animate-spin" />
                                Guardando...
                            </>
                        ) : (
                            <>
                                <Save className="size-4" />
                                {isEditMode ? "Guardar cambios" : "Registrar cliente"}
                            </>
                        )}
                    </Button>
                </div>
            </form>
        </Modal>
    );
};

export default AddOrEditClientModal;
