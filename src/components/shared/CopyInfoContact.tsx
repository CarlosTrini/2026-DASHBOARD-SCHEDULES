import { CheckCheck, Copy, User } from "lucide-react";
import Tooltip from "../ui/tooltip/Tooltip";
import Alert from "../ui/alert/Alert";
import { useState } from "react";
import { mockDelay } from "@/utils/fakeData";

interface Props {
    email?: string;
    phone?: string;
    emergencyPhone?: string;
    whatsapp?: string;
    name?: string;
}
const CopyInfoContact = ({ email, phone, emergencyPhone, whatsapp, name }: Props) => {

    const [copySuccess, setCopySuccess] = useState(false);

    const copyToClipboard = async (text: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopySuccess(!copySuccess)
            return true;
        } catch (error) {
            console.error("Error al copiar al portapapeles:", error);
            return false;
        }
        finally {
            await mockDelay(1000);
            setCopySuccess(false)
        }
    }

    return (

        <Tooltip trigger="click" position="top" showCloseIcon={false} content={
            <div className="flex flex-col gap-2 system-text-theme-light">
                {
                    copySuccess
                        ? (
                            <span className="text-xs text-center text-success">Copiado!!</span>
                        )
                        : (
                            <>
                                {
                                    name && (
                                        <span className="inline-flex justify-center gap-1 border-b border-gray/90 text-xs">
                                            <User className="size-3.5 text-brand shrink-0" /> {name}
                                        </span>

                                    )
                                }
                            </>

                        )
                }
                {
                    email && (
                        <button onClick={() => copyToClipboard(email!)} className=" text-xs hover:bg-gray px-2 py-1 rounded-md">
                            Copiar Correo
                        </button>
                    )
                }
                {
                    phone && (
                        <button onClick={() => copyToClipboard(phone!)} className="text-xs hover:bg-gray px-2 py-1 rounded-md">Copiar Teléfono</button>
                    )
                }
                {
                    emergencyPhone && (
                        <button onClick={() => copyToClipboard(emergencyPhone!)} className="text-xs hover:bg-gray px-2 py-1 rounded-md">Copiar Teléfono emergencia</button>
                    )
                }
                {
                    whatsapp && (
                        <button onClick={() => copyToClipboard(whatsapp!)} className="text-xs hover:bg-gray px-2 py-1 rounded-md">Copiar Whatsapp</button>
                    )
                }
            </div>
        }>
            <Copy className="size-3.5 text-gray" />

        </Tooltip>
    );
}

export default CopyInfoContact;