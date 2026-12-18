"use client";

// HOOKS
import { useState } from "react";
// COMPONENTS
import Checkbox from "@/components/form/input/Checkbox";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import Button from "@/components/ui/button/Button";
import TopAuth from "../components/TopAuth";
import BackgroundAuth from "../components/BackgroundAuth";
import Alert from "@/components/ui/alert/Alert";

// SCHEMA
import { authLoginSchema, authLoginData, authLoginDefaultValues } from './schemas/authLoginSchema';

// NAVIGATION
import { useRouter } from 'next/navigation';
import Link from "next/link";
import { ROUTES_LINKS } from "@/utils/constants";

// ICONS
import { EyeClosedIcon, EyeIcon, Loader } from "lucide-react";

// LIBRARIES
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from "@tanstack/react-query";

// STORES
import { useUserStore } from "@/store/useUserStore";
import { useHeadquarterStore } from "@/store/useHeadquarterStore";
import { useOrganizationStore } from "@/store/useOrganizationStore";

// SERVICES
import { AuthActionService } from "../services/index";
import { saveCookieToken } from "@/utils/cookieActionsToken";
import { HeadquartersActionService } from "@/features/headquarters/services";
import Select from "@/components/form/select/Select";

export default function SignInView() {

    // ROUTER - STATES
    const [showPassword, setShowPassword] = useState(false);
    const Navigate = useRouter();

    // ZUSTAND
    const { setToken, setUserInfo, setIsAuthenticated, setPermissions, setUserRole } = useUserStore();
    const { setCurrentHeadquarter, setAllHeadquarters } = useHeadquarterStore();
    const { setCurrentOrganization } = useOrganizationStore();

    // HOOK-FORM
    const { register, reset, formState: { errors }, handleSubmit, setValue } = useForm<authLoginData>({
        resolver: zodResolver(authLoginSchema),
        defaultValues: authLoginDefaultValues
    });

    // MUTATE PARA HEADQUARTERS
    const { mutate: handleQuarters } = useMutation({
        mutationKey: ['headquarter-by-id'],
        mutationFn: (id: string) => HeadquartersActionService.getHqsById(id),
        onSuccess: (res) => {
            setCurrentHeadquarter(res);
            Navigate.push(ROUTES_LINKS.admin_route);
        },
        onError: () => {
            console.error('Error al obtener la sede');
        }
    });

    // MUTATE PARA LOGIN
    const { mutate: handleLogin, isPending, isError, error } = useMutation({
        mutationKey: ['login-form'],
        mutationFn: (data: authLoginData) => AuthActionService.authLogin(data),
        onSuccess: (res) => {
            const dataUser = res.user;

            if (dataUser) {
                saveCookieToken(dataUser.token);
                setToken(dataUser.token);
                setUserInfo(dataUser);
                setUserRole(dataUser.role);
                setIsAuthenticated(true);
                setPermissions(dataUser.permissions);
                if (res.organization) {
                    setCurrentOrganization(res.organization);
                }
                reset();

                // Revisar a cuántas sedes pertenece este usuario
                if (dataUser.idHeadquarters.length >= 2) {
                    setAllHeadquarters(dataUser.idHeadquarters);
                    Navigate.push(ROUTES_LINKS.overlay_route);
                } else if (dataUser.idHeadquarters.length === 1) {
                    handleQuarters(dataUser.idHeadquarters[0]);
                } else {
                    Navigate.push(ROUTES_LINKS.admin_route);
                }
            }
        },
        onError: (err) => {
            console.error(err);
        }
    });

    const handleLoginSubmit = (data: authLoginData) => {
        handleLogin(data);
    };

    return (
        <>

            <BackgroundAuth>
                <TopAuth
                    breadcrumbText='Portal de citas'
                    pageTitle='Iniciar Sesión'
                    subtitle='Ingresa tus credenciales para acceder a la plataforma.'
                />

                {/* Formulario */}
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        handleSubmit(handleLoginSubmit)(e);
                    }}
                    noValidate
                    className="space-y-4.5"
                >
                    {/* Campo Correo Electrónico */}
                    <div>
                        <Label
                            htmlFor="email"
                            className="text-xs font-semibold text-gray-dark dark:text-light-accent tracking-wide uppercase"
                        >
                            Correo Electrónico <span className="text-error">*</span>
                        </Label>
                        <Input
                            id="email"
                            type="email"
                            placeholder="correo@ejemplo.com"
                            size="md"
                            {...register('email')}
                            error={!!errors.email}
                            className="rounded-xl border-gray/20 dark:border-white/10 bg-gray-50/50 dark:bg-black-light/50 text-gray-dark dark:text-light-accent placeholder:text-gray/40 focus:ring-2 focus:ring-brand/30 transition-all"
                        />
                        {/* {errors.email && (
                            <p className="mt-1 text-xs text-error font-medium">{errors.email.message}</p>
                        )} */}
                    </div>

                    {/* Campo Contraseña */}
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
                                placeholder="••••••••"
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
                        {/* {errors.password && (
                            <p className="mt-1 text-xs text-error font-medium">{errors.password.message}</p>
                        )} */}
                    </div>

                    {/* Recordar sesión y Olvidé contraseña */}
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                        <div className="flex items-center gap-2">
                            <Checkbox
                                id="remember"
                                {...register('rememberMe')}
                                error={!!errors.rememberMe}
                            />
                            <label
                                htmlFor="remember"
                                className="cursor-pointer text-xs sm:text-sm font-medium text-gray dark:text-gray-light select-none hover:text-gray-dark dark:hover:text-light transition-colors"
                            >
                                Recordar sesión
                            </label>
                        </div>
                        <Link
                            href="/reset-password"
                            className="text-xs sm:text-sm font-medium text-brand hover:underline dark:text-brand-light transition-colors"
                        >
                            ¿Olvidaste tu contraseña?
                        </Link>
                    </div>

                    {/* Botón Iniciar Sesión */}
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
                                    Iniciando sesión...
                                </span>
                            ) : (
                                <span>Iniciar sesión</span>
                            )}
                        </Button>
                    </div>
                </form>


                {/* Redirección a Registro */}
                <div className="mt-6 pt-5 border-t border-gray/10 dark:border-white/10 text-center">
                    <p className="text-xs sm:text-sm text-gray dark:text-gray-light">
                        ¿No tienes una cuenta?{" "}
                        <Link
                            href={ROUTES_LINKS.signup_route}
                            className="font-semibold text-brand hover:underline dark:text-brand-light transition-colors"
                        >
                            Registrarse
                        </Link>
                    </p>
                </div>


                <div className="border border-warning p-4 rounded-xl mt-3">
                    <p className="text-sm font-semibold text-warning mb-1">Test de inicio de sesión</p>
                    <span className="text-xs font-medium text-gray-dark dark:text-gray-light">organizaciones:</span>
                    <Select
                        size="sm"
                        options={[
                            { value: 'tattoo', label: 'Tatuajes' },
                            { value: 'barber', label: 'Barbería' },
                            { value: 'dentist', label: 'Dentista' },
                            { value: 'optic', label: 'Óptica' },
                        ]}
                        onChange={(value) => {
                            const org = value.target.value;
                            console.log(org);
                            if (org == 'tattoo') {
                                setValue('email', 'admin@tintaeterna.com');
                                setValue('password', 'Password123!');
                            }
                            else if (org == 'barber') {
                                setValue('email', 'admin@aurastudio.com');
                                setValue('password', 'Password123!');
                            }
                            else if (org === 'dentist') {
                                setValue('email', 'admin@dentalsonrisas.com');
                                setValue('password', 'Password123!');
                            }
                            else if (org === 'optic') {
                                setValue('email', 'admin@opticavision.com');
                                setValue('password', 'Password123!');
                            }
                        }}
                    />
                </div>
            </BackgroundAuth>




            {/* ALERTA DE ERROR */}
            {isError && (
                <Alert
                    title={error?.message || "Error al iniciar sesión"}
                    variant="error"
                    timer={3000}
                    position="top-center"
                />
            )}
        </>
    );
}
