"use client";

// NOTA: Al usar este componente, envuelve cada elemento en <SwiperSlide>
// Puedes importarlo directo desde aquí o desde "swiper/react":
// import SwiperComponent, { SwiperSlide } from "@/components/swiper/SwiperComponent";

import { useId, type ReactNode } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Navigation, Pagination } from "swiper/modules";
import type { SwiperI } from "./swiperType";

import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import styles from "./swiperStyles.module.css";

export { SwiperSlide };

interface Props {
    children: ReactNode;
    optionsSwiper?: SwiperI;
    classSwiperWrapperUser?: string;
    classSwiperUser?: string;
    classNavigationUser?: string;
    classPaginationUser?: string;
    navigationUser?: boolean;
    paginationUser?: boolean;
}

const defaultOptionsSwiper: SwiperI = {
    slidesPerView: 1,
    spaceBetween: 20,
    loop: true,
    autoplay: {
        delay: 3000,
        disableOnInteraction: false,
        pauseOnMouseEnter: true,
    },
    breakpoints: {
        640: {
            // sm
            slidesPerView: 1,
            spaceBetween: 10,
        },
        768: {
            // md
            slidesPerView: 2,
            spaceBetween: 24,
        },
        1024: {
            // lg
            slidesPerView: 3,
            spaceBetween: 32,
        },
        1280: {
            // xl
            slidesPerView: 4,
            spaceBetween: 40,
        },
        1536: {
            // 2xl
            slidesPerView: 5,
            spaceBetween: 48,
        },
    },
};

const SwiperComponent = ({
    children,
    optionsSwiper,
    classSwiperWrapperUser = "",
    classSwiperUser = "",
    classNavigationUser = "",
    classPaginationUser = "",
    navigationUser = false,
    paginationUser = false,
}: Props) => {
    // ID único para evitar colisiones si hay varios sliders en la misma vista
    const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
    const baseOptions = optionsSwiper ?? defaultOptionsSwiper;
    const modules = baseOptions.modules ?? [Autoplay, Navigation, Pagination];

    const paginationConfig: SwiperI["pagination"] = paginationUser
        ? {
              clickable: true,
              type: "bullets",
              ...(typeof baseOptions.pagination === "object" ? baseOptions.pagination : {}),
              el: `.swiper-pagination-${uid}`,
          }
        : false;

    const navigationConfig: SwiperI["navigation"] = navigationUser
        ? {
              ...(typeof baseOptions.navigation === "object" ? baseOptions.navigation : {}),
              nextEl: `.swiper-next-${uid}`,
              prevEl: `.swiper-prev-${uid}`,
          }
        : false;

    return (
        <div className={`${styles.classSwiperWrapper} ${classSwiperWrapperUser}`}>
            <Swiper
                {...baseOptions}
                modules={modules}
                pagination={paginationConfig}
                navigation={navigationConfig}
                className={`${styles.classSwiper} ${classSwiperUser}`}
            >
                {children}
            </Swiper>

            {paginationUser && (
                <div
                    className={`swiper-pagination swiper-pagination-${uid} ${classPaginationUser}`}
                />
            )}

            {navigationUser && (
                <>
                    <div
                        className={`swiper-button-prev swiper-prev-${uid} ${classNavigationUser}`}
                    />
                    <div
                        className={`swiper-button-next swiper-next-${uid} ${classNavigationUser}`}
                    />
                </>
            )}
        </div>
    );
};

export default SwiperComponent;

/*
// EJEMPLO DE USO EN REACT / NEXT.JS:
import SwiperComponent, { SwiperSlide } from "@/components/swiper/SwiperComponent";
import type { SwiperI } from "@/components/swiper/swiperType";

const toolsSwiperOptions: SwiperI = {
    slidesPerView: 1,
    spaceBetween: 10,
    loop: true,
    autoplay: {
        delay: 2500,
        disableOnInteraction: false,
        pauseOnMouseEnter: true,
    },
    breakpoints: {
        640: { slidesPerView: 2, spaceBetween: 10 },
        768: { slidesPerView: 2, spaceBetween: 24 },
        1024: { slidesPerView: 3, spaceBetween: 25 },
    },
};

<SwiperComponent
    optionsSwiper={toolsSwiperOptions}
    classSwiperWrapperUser="pb-[45px]"
    classSwiperUser="w-full"
    classNavigationUser="!size-8"
    classPaginationUser="!bottom-0"
    paginationUser={true}
    navigationUser={true}
>
    {items.map((item) => (
        <SwiperSlide key={item.id} className="h-auto">
            <article className="h-full p-6 rounded-2xl system-generic-border">
                {item.title}
            </article>
        </SwiperSlide>
    ))}
</SwiperComponent>
*/
