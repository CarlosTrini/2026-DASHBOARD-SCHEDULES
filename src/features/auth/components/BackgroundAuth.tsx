"use client";
import React from "react";
import Image from "next/image";
import { Sparkles, ShieldCheck, Building2, CalendarCheck2, Calendar } from "lucide-react";

interface Props {
    children: React.ReactNode;
}

const BackgroundAuth = ({ children }: Props) => {
    return (
        <main className="min-h-screen w-full flex flex-col lg:flex-row bg-light dark:bg-black-light overflow-hidden">
            {/* LADO IZQUIERDO: FORMULARIO LIMPIO, ENFOCADO Y ACCESIBLE */}
            <div className="w-full lg:w-1/2 flex flex-col justify-between p-6 sm:p-10 lg:p-12 xl:p-16 overflow-y-auto custom-scrollbar min-h-screen">
                <div className="w-full max-w-md mx-auto my-auto py-6">
                    {children}
                </div>

                {/* Footer sutil del lado del formulario */}
                <div className="w-full max-w-md mx-auto pt-6 text-center lg:text-left text-xs text-gray/60 dark:text-gray-light/50">
                    © {new Date().getFullYear()} Admin Schedules Dashboard. Todos los derechos reservados.
                </div>
            </div>

            {/* LADO DERECHO: PANEL VISUAL / SHOWCASE (Visible en pantallas grandes) */}
            <div className="hidden lg:flex lg:w-1/2 relative bg-gray-950 flex-col justify-between p-12 xl:p-16 overflow-hidden select-none border-l border-gray/10 dark:border-white/5">
                {/* Imagen fotográfica de fondo optimizada con cover */}
                <Image
                    src="/images/auth.webp"
                    alt="Plataforma de citas"
                    fill
                    priority
                    className="object-cover object-center opacity-45 dark:opacity-35 pointer-events-none select-none scale-105"
                />

                {/* Degradados cinemáticos para legibilidad y profundidad */}
                <div className="absolute inset-0 bg-linear-to-t from-gray-950 via-gray-950/60 to-gray-950/20 pointer-events-none" />
                <div className="absolute inset-0 bg-brand/10 mix-blend-color-dodge pointer-events-none" />

                {/* Luces ambientales suaves */}
                <div className="absolute top-1/4 right-10 w-80 h-80 bg-brand/25 blur-[130px] rounded-full pointer-events-none" />
                <div className="absolute bottom-1/3 left-10 w-80 h-80 bg-brand-light/20 blur-[130px] rounded-full pointer-events-none" />

                {/* Encabezado del Showcase */}
                <div className="relative z-10 flex items-center justify-between">
                    <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 dark:bg-white/5 backdrop-blur-md border border-white/15 text-white text-xs font-semibold shadow-xs">
                        <Sparkles className="size-3.5 text-brand-light" />
                        <span>SaaS Multi-Sede v2.4</span>
                    </div>
                </div>

                {/* Tarjeta flotante de propuesta de valor con Glassmorphism */}
                <div className="relative z-10 my-auto py-8">
                    <div className="max-w-lg p-8 rounded-3xl bg-white/10 dark:bg-white/5 backdrop-blur-2xl border border-white/20 dark:border-white/10 shadow-2xl space-y-5 ring-1 ring-white/10">
                        <div className="size-12 rounded-2xl bg-brand text-white flex items-center justify-center shadow-theme-sm">
                            <CalendarCheck2 className="size-6" />
                        </div>

                        <div className="space-y-2">
                            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-snug">
                                Control total de agendas, citas y colaboradores.
                            </h2>
                            <p className="text-sm text-white/80 leading-relaxed font-normal">
                                Centraliza múltiples sucursales, automatiza horarios de atención y garantiza una experiencia fluida para tu equipo y pacientes.
                            </p>
                        </div>

                        {/* Píldoras de características rápidas */}
                        <div className="pt-2 flex flex-wrap gap-2.5">
                            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur-sm border border-white/10 text-xs font-medium text-white">
                                <Building2 className="size-3.5 text-brand-light" />
                                <span>Multi-Sucursal</span>
                            </div>
                            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur-sm border border-white/10 text-xs font-medium text-white">
                                <ShieldCheck className="size-3.5 text-emerald-400" />
                                <span>Aislamiento Tenant</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer inferior del showcase */}
                <div className="relative z-10 flex items-center justify-between text-xs text-white/60 border-t border-white/10 pt-6">
                    <span>Tu agenda al alcance de tu mano</span>
                    <span>TVTech © 2026</span>
                </div>
            </div>
        </main>
    );
};

export default BackgroundAuth;
