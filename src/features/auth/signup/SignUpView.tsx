"use client";

// HOOKS
import { useState } from "react";
// COMPONENTS
import TopAuth from "../components/TopAuth";
import Checkbox from "@/components/form/input/Checkbox";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import Button from "@/components/ui/button/Button";
import Alert from "@/components/ui/alert/Alert";
import BackgroundAuth from "../components/BackgroundAuth";

// ICONS
import { EyeClosedIcon, EyeIcon, Loader } from "lucide-react";

// NAVIGATION
import Link from "next/link";
import { ROUTES_LINKS } from "@/utils/constants";

// FORM & VALIDATION
import { useForm } from 'react-hook-form';
import { zodResolver } from "@hookform/resolvers/zod";
import { authRegisterData, authRegisterDefaultValues, auhtRegisterSchema } from "./schemas/authRegisterSchema";

export default function SignupView() {

    // STATES
    const [showPassword, setShowPassword] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [showAlertSuccess, setShowAlertSuccess] = useState(false);
    const isPending = false;

    // HOOK-FORM
    const { register, handleSubmit, formState: { errors } } = useForm<authRegisterData>({
        resolver: zodResolver(auhtRegisterSchema),
        defaultValues: authRegisterDefaultValues
    });

    const handleRegisterSubmit = (_data: authRegisterData) => {
        setErrorMsg('');
        // TODO: Integrar mutación de registro con backend
    };

    return (
        <BackgroundAuth>
            <TopAuth
                breadcrumbText='Nuevo Registro'
                pageTitle='Crear Cuenta'
                subtitle='Ingresa tus datos para registrarte en la plataforma.'
                showSocialLogin={false}
            />

            {/* Formulario */}
            <form onSubmit={handleSubmit(handleRegisterSubmit)} noValidate className="space-y-4">
                {/* Nombre y Apellidos */}
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    {/* Nombre */}
                    <div>
                        <Label
                            htmlFor="name"
                            className="text-xs font-semibold text-gray-dark dark:text-light-accent tracking-wide uppercase"
                        >
                            Nombre <span className="text-error">*</span>
                        </Label>
                        <Input
                            type="text"
                            id="name"
                            placeholder="Carlos"
                            size="md"
                            {...register('name')}
                            error={!!errors.name}
                            className="rounded-xl border-gray/20 dark:border-white/10 bg-gray-50/50 dark:bg-black-light/50 text-gray-dark dark:text-light-accent placeholder:text-gray/40 focus:ring-2 focus:ring-brand/30 transition-all"
                        />
                        {errors.name && (
                            <p className="mt-1 text-xs text-error font-medium">{errors.name.message}</p>
                        )}
                    </div>

                    {/* Apellidos */}
                    <div>
                        <Label
                            htmlFor="lname"
                            className="text-xs font-semibold text-gray-dark dark:text-light-accent tracking-wide uppercase"
                        >
                            Apellidos <span className="text-error">*</span>
                        </Label>
                        <Input
                            type="text"
                            id="lname"
                            placeholder="Martínez"
                            size="md"
                            {...register('lastName')}
                            error={!!errors.lastName}
                            className="rounded-xl border-gray/20 dark:border-white/10 bg-gray-50/50 dark:bg-black-light/50 text-gray-dark dark:text-light-accent placeholder:text-gray/40 focus:ring-2 focus:ring-brand/30 transition-all"
                        />
                        {errors.lastName && (
                            <p className="mt-1 text-xs text-error font-medium">{errors.lastName.message}</p>
                        )}
                    </div>
                </div>

                {/* Correo Electrónico */}
                <div>
                    <Label
                        htmlFor="email"
                        className="text-xs font-semibold text-gray-dark dark:text-light-accent tracking-wide uppercase"
                    >
                        Correo Electrónico <span className="text-error">*</span>
                    </Label>
                    <Input
                        type="email"
                        id="email"
                        placeholder="usuario@ejemplo.com"
                        size="md"
                        {...register('email')}
                        error={!!errors.email}
                        className="rounded-xl border-gray/20 dark:border-white/10 bg-gray-50/50 dark:bg-black-light/50 text-gray-dark dark:text-light-accent placeholder:text-gray/40 focus:ring-2 focus:ring-brand/30 transition-all"
                    />
                    {errors.email && (
                        <p className="mt-1 text-xs text-error font-medium">{errors.email.message}</p>
                    )}
                </div>

                {/* Contraseña */}
                <div>
                    <Label
                        htmlFor="password"
                        className="text-xs font-semibold text-gray-dark dark:text-light-accent tracking-wide uppercase"
                    >
                        Contraseña <span className="text-error">*</span>
                    </Label>
                    <div className="relative">
                        <Input
                            id="password"
                            type={showPassword ? "text" : "password"}
                            placeholder="Crea tu contraseña"
                            size="md"
                            {...register('password')}
                            error={!!errors.password}
                            className="rounded-xl border-gray/20 dark:border-white/10 bg-gray-50/50 dark:bg-black-light/50 text-gray-dark dark:text-light-accent placeholder:text-gray/40 focus:ring-2 focus:ring-brand/30 transition-all pr-11"
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-gray/60 hover:text-gray-dark dark:text-gray-light/60 dark:hover:text-light transition-colors cursor-pointer"
                            tabIndex={-1}
                            aria-label={showPassword ? "Ocultar contraseña" : "Ver contraseña"}
                        >
                            {showPassword ? (
                                <EyeIcon className="size-4.5 text-brand" />
                            ) : (
                                <EyeClosedIcon className="size-4.5 text-gray/60 dark:text-gray-light/60" />
                            )}
                        </button>
                    </div>
                    {errors.password && (
                        <p className="mt-1 text-xs text-error font-medium">{errors.password.message}</p>
                    )}
                </div>

                {/* Términos y Condiciones */}
                <div className="flex items-start gap-2.5 pt-1">
                    <Checkbox
                        id="terms"
                        {...register('termsAndConditions')}
                        error={!!errors.termsAndConditions}
                    />
                    <label
                        htmlFor="terms"
                        className="cursor-pointer text-xs sm:text-sm text-gray dark:text-gray-light leading-relaxed select-none pt-0.5"
                    >
                        Acepto los{" "}
                        <span className="font-semibold text-brand hover:underline dark:text-brand-light">
                            Términos y Condiciones
                        </span>{" "}
                        y la{" "}
                        <span className="font-semibold text-brand hover:underline dark:text-brand-light">
                            Política de Privacidad
                        </span>.
                    </label>
                </div>
                {errors.termsAndConditions && (
                    <p className="text-xs text-error font-medium">{errors.termsAndConditions.message}</p>
                )}

                {/* Botón de Envío */}
                <div className="pt-2">
                    <Button
                        disabled={isPending}
                        type="submit"
                        variant="solid"
                        typeButton="primary"
                        size="md"
                        className="w-full h-11 justify-center rounded-xl font-semibold shadow-theme-xs hover:shadow-theme-md transition-all cursor-pointer"
                    >
                        {isPending ? (
                            <span className="flex gap-2 items-center">
                                <Loader className="size-5 text-white animate-[spin_2s_linear_infinite]" />
                                Creando cuenta...
                            </span>
                        ) : (
                            <span>Crear Cuenta</span>
                        )}
                    </Button>

                    {errorMsg !== '' && (
                        <p className="mt-2 text-xs text-error bg-error/10 p-2.5 rounded-xl text-center font-medium">
                            {errorMsg}
                        </p>
                    )}

                    {showAlertSuccess && (
                        <Alert
                            timer={false}
                            variant="success"
                            title="Usuario creado exitosamente"
                            message="Ahora puedes iniciar sesión con tus credenciales."
                            showLink={true}
                            linkHref={ROUTES_LINKS.signin_route}
                            linkText="Iniciar Sesión"
                        />
                    )}
                </div>
            </form>

            {/* Redirección a Iniciar Sesión */}
            <div className="mt-6 pt-5 border-t border-gray/10 dark:border-white/10 text-center">
                <p className="text-xs sm:text-sm text-gray dark:text-gray-light">
                    ¿Ya tienes una cuenta?{" "}
                    <Link
                        href={ROUTES_LINKS.signin_route}
                        className="font-semibold text-brand hover:underline dark:text-brand-light transition-colors"
                    >
                        Iniciar Sesión
                    </Link>
                </p>
            </div>
        </BackgroundAuth>
    );
}
