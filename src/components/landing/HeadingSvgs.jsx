import React from 'react';

/* Clean, restrained subtle blink animation for avatar eyes */
export const HeadingSvgStyles = () => (
    <style>{`
        @keyframes avatarEyeBlink {
            0%, 92%, 100% { transform: scaleY(1); }
            96% { transform: scaleY(0.12); }
        }
        .avatar-eye {
            transform-box: fill-box;
            transform-origin: center;
            animation: avatarEyeBlink 4.6s ease-in-out infinite;
        }
    `}</style>
);

const AvatarFrame = ({ bg = '#EAF3FB', ring = '#0F172A', dark = false, children, className = '' }) => (
    <div
        className={`hidden sm:flex shrink-0 w-[76px] h-[76px] rounded-full items-center justify-center transition-transform duration-300 hover:scale-105 select-none ${
            dark ? 'shadow-[0_6px_18px_-4px_rgba(0,0,0,0.45)]' : 'shadow-[0_6px_18px_-6px_rgba(15,23,42,0.16)]'
        } ${className}`}
        style={{ backgroundColor: bg, border: `2px solid ${dark ? '#38BDF8' : ring}` }}
        aria-hidden="true"
    >
        {children}
    </div>
);

/* 1. Coder / Developer Student Avatar (Glasses + Headphones + Hoodie) */
export const CoderAvatarSvg = ({ className = '' }) => (
    <AvatarFrame bg="#EBF4FC" className={className}>
        <svg width="72" height="72" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
            <clipPath id="clip-coder">
                <circle cx="40" cy="40" r="36" />
            </clipPath>
            <g clipPath="url(#clip-coder)">
                {/* Hoodie Shoulders */}
                <path d="M14 78C16 62 26 56 40 56C54 56 64 62 66 78H14Z" fill="#004AAD" stroke="#0F172A" strokeWidth="2.4" strokeLinejoin="round" />
                <path d="M33 57L40 65L47 57" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" strokeLinejoin="round" />
                {/* Neck */}
                <rect x="35" y="48" width="10" height="10" rx="4" fill="#F2BE9B" stroke="#0F172A" strokeWidth="2.2" />
                {/* Headphone Band */}
                <path d="M21 38C21 24 29 16 40 16C51 16 59 24 59 38" stroke="#0F172A" strokeWidth="3.2" strokeLinecap="round" />
                {/* Hair Back */}
                <path d="M24 35C23 23 30 18 40 18C50 18 57 23 56 35" fill="#1E293B" stroke="#0F172A" strokeWidth="2.2" />
                {/* Headphone Ear Cups */}
                <rect x="17" y="34" width="7" height="14" rx="3.5" fill="#5899B5" stroke="#0F172A" strokeWidth="2.2" />
                <rect x="56" y="34" width="7" height="14" rx="3.5" fill="#5899B5" stroke="#0F172A" strokeWidth="2.2" />
                {/* Face */}
                <rect x="25" y="23" width="30" height="30" rx="14" fill="#F5C9AA" stroke="#0F172A" strokeWidth="2.3" />
                {/* Hair Fringe */}
                <path d="M25 32C27 25 33 23 41 24C47 24.5 52 27 55 31C54 22 48 18 40 18C31 18 25 23 25 32Z" fill="#1E293B" stroke="#0F172A" strokeWidth="2.1" strokeLinejoin="round" />
                {/* Round Glasses */}
                <circle cx="33.5" cy="38" r="5.2" fill="#FFFFFF" fillOpacity="0.45" stroke="#0F172A" strokeWidth="2" />
                <circle cx="46.5" cy="38" r="5.2" fill="#FFFFFF" fillOpacity="0.45" stroke="#0F172A" strokeWidth="2" />
                <path d="M38.7 38H41.3" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" />
                {/* Eyes */}
                <circle cx="33.5" cy="38" r="1.7" fill="#0F172A" className="avatar-eye" />
                <circle cx="46.5" cy="38" r="1.7" fill="#0F172A" className="avatar-eye" />
                {/* Friendly Smile */}
                <path d="M35.5 45.5C37.5 47.6 42.5 47.6 44.5 45.5" stroke="#0F172A" strokeWidth="2.1" strokeLinecap="round" />
                {/* Tiny Laptop Edge */}
                <path d="M24 76L27 65H53L56 76H24Z" fill="#E2E8F0" stroke="#0F172A" strokeWidth="2" strokeLinejoin="round" />
                <circle cx="40" cy="71" r="1.6" fill="#004AAD" />
            </g>
        </svg>
    </AvatarFrame>
);

/* 2. Graduate Student Avatar (Mortarboard Cap + Golden Tassel) */
export const GraduateAvatarSvg = ({ dark = false, className = '' }) => (
    <AvatarFrame bg={dark ? '#132744' : '#FEF6E4'} dark={dark} className={className}>
        <svg width="72" height="72" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
            <clipPath id="clip-grad">
                <circle cx="40" cy="40" r="36" />
            </clipPath>
            <g clipPath="url(#clip-grad)">
                {/* Gown / Blazer */}
                <path d="M14 78C16 62 26 57 40 57C54 57 64 62 66 78H14Z" fill="#0F172A" stroke="#0F172A" strokeWidth="2.3" />
                {/* Collar & Tie */}
                <path d="M34 57L40 67L46 57H34Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.8" strokeLinejoin="round" />
                <path d="M40 60V69" stroke="#004AAD" strokeWidth="2.6" strokeLinecap="round" />
                {/* Neck */}
                <rect x="35" y="49" width="10" height="9" rx="4" fill="#E4AE88" stroke="#0F172A" strokeWidth="2.2" />
                {/* Face */}
                <rect x="26" y="27" width="28" height="27" rx="13" fill="#EAB794" stroke="#0F172A" strokeWidth="2.3" />
                {/* Ears */}
                <circle cx="25.5" cy="40" r="3" fill="#EAB794" stroke="#0F172A" strokeWidth="2" />
                <circle cx="54.5" cy="40" r="3" fill="#EAB794" stroke="#0F172A" strokeWidth="2" />
                {/* Eyes & Warm Smile */}
                <circle cx="34.5" cy="39.5" r="1.9" fill="#0F172A" className="avatar-eye" />
                <circle cx="45.5" cy="39.5" r="1.9" fill="#0F172A" className="avatar-eye" />
                <path d="M35 46C37.5 48.5 42.5 48.5 45 46" stroke="#0F172A" strokeWidth="2.1" strokeLinecap="round" />
                {/* Graduation Mortarboard Cap */}
                <path d="M27 28H53V32.5C47 34.5 33 34.5 27 32.5V28Z" fill="#1E293B" stroke="#0F172A" strokeWidth="2.2" strokeLinejoin="round" />
                <path d="M40 14L62 23.5L40 31.5L18 23.5L40 14Z" fill="#004AAD" stroke="#0F172A" strokeWidth="2.3" strokeLinejoin="round" />
                {/* Golden Tassel */}
                <path d="M56 26V38" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" />
                <circle cx="56" cy="39.5" r="2.6" fill="#F59E0B" stroke="#0F172A" strokeWidth="1.5" />
            </g>
        </svg>
    </AvatarFrame>
);

/* 3. Friendly Mentor / LMS Coordinator Avatar (Hair Bun + Glasses + Blazer) */
export const MentorAvatarSvg = ({ className = '' }) => (
    <AvatarFrame bg="#EEF6FA" className={className}>
        <svg width="72" height="72" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
            <clipPath id="clip-mentor">
                <circle cx="40" cy="40" r="36" />
            </clipPath>
            <g clipPath="url(#clip-mentor)">
                {/* Hair Bun */}
                <circle cx="40" cy="17" r="8.5" fill="#1E293B" stroke="#0F172A" strokeWidth="2.2" />
                {/* Blazer Shoulders */}
                <path d="M15 78C17 62 27 57 40 57C53 57 63 62 65 78H15Z" fill="#3D7690" stroke="#0F172A" strokeWidth="2.3" />
                <path d="M34 57L40 68L46 57" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" strokeLinejoin="round" />
                {/* Neck */}
                <rect x="35.5" y="49" width="9" height="9" rx="4" fill="#F1BD9B" stroke="#0F172A" strokeWidth="2.1" />
                {/* Hair Sides */}
                <path d="M23 41C23 26 30 20 40 20C50 20 57 26 57 41V46H23V41Z" fill="#1E293B" stroke="#0F172A" strokeWidth="2.2" />
                {/* Face */}
                <rect x="26.5" y="25" width="27" height="28" rx="13" fill="#F7CEB2" stroke="#0F172A" strokeWidth="2.2" />
                {/* Swept Bangs */}
                <path d="M26.5 34C30 27 37 25 46 27C50 28 52.5 31 53.5 34C53 25 47 21 40 21C32 21 26.5 26 26.5 34Z" fill="#1E293B" stroke="#0F172A" strokeWidth="2" strokeLinejoin="round" />
                {/* Eyes + Rosy Cheeks + Smile */}
                <circle cx="34.5" cy="39" r="1.8" fill="#0F172A" className="avatar-eye" />
                <circle cx="45.5" cy="39" r="1.8" fill="#0F172A" className="avatar-eye" />
                <circle cx="30.5" cy="43" r="2.2" fill="#FDA4AF" fillOpacity="0.6" />
                <circle cx="49.5" cy="43" r="2.2" fill="#FDA4AF" fillOpacity="0.6" />
                <path d="M35.5 45.5C37.8 47.8 42.2 47.8 44.5 45.5" stroke="#0F172A" strokeWidth="2.1" strokeLinecap="round" />
                {/* Headset Mic */}
                <path d="M54 40C54 45 50 48 45 48" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" />
                <circle cx="44" cy="48" r="2" fill="#004AAD" stroke="#0F172A" strokeWidth="1.4" />
            </g>
        </svg>
    </AvatarFrame>
);

/* 4. Campus Student Avatar (Backpack Straps + Polo Shirt + Notebook) */
export const CampusStudentAvatarSvg = ({ className = '' }) => (
    <AvatarFrame bg="#ECFDF5" className={className}>
        <svg width="72" height="72" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
            <clipPath id="clip-campus">
                <circle cx="40" cy="40" r="36" />
            </clipPath>
            <g clipPath="url(#clip-campus)">
                {/* Polo Shirt */}
                <path d="M14 78C16 62 26 57 40 57C54 57 64 62 66 78H14Z" fill="#0EA5E9" stroke="#0F172A" strokeWidth="2.3" />
                {/* Backpack Straps */}
                <path d="M25 60L23 78M55 60L57 78" stroke="#0F172A" strokeWidth="4.2" strokeLinecap="round" />
                <path d="M25 60L23 78M55 60L57 78" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
                {/* Neck */}
                <rect x="35" y="49" width="10" height="9" rx="4" fill="#E8B590" stroke="#0F172A" strokeWidth="2.1" />
                {/* Face */}
                <rect x="26" y="24" width="28" height="29" rx="13.5" fill="#F2C29E" stroke="#0F172A" strokeWidth="2.3" />
                {/* Tousled Hair */}
                <path d="M25 33C25 22 32 17 41 18C49 18.5 55 23 55 32C51 27 45 25 38 26C32 27 28 29 25 33Z" fill="#1E293B" stroke="#0F172A" strokeWidth="2.1" strokeLinejoin="round" />
                {/* Eyes & Big Smile */}
                <circle cx="34.5" cy="38.5" r="1.9" fill="#0F172A" className="avatar-eye" />
                <circle cx="45.5" cy="38.5" r="1.9" fill="#0F172A" className="avatar-eye" />
                <path d="M34.5 45C37 48.2 43 48.2 45.5 45" stroke="#0F172A" strokeWidth="2.2" strokeLinecap="round" />
            </g>
        </svg>
    </AvatarFrame>
);

/* 5. Engineering Track Student Avatar (ID Lanyard + Spectacles) */
export const EngineerAvatarSvg = ({ className = '' }) => (
    <AvatarFrame bg="#EEF2FF" className={className}>
        <svg width="72" height="72" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
            <clipPath id="clip-eng">
                <circle cx="40" cy="40" r="36" />
            </clipPath>
            <g clipPath="url(#clip-eng)">
                {/* Jacket */}
                <path d="M14 78C16 62 26 57 40 57C54 57 64 62 66 78H14Z" fill="#1E293B" stroke="#0F172A" strokeWidth="2.3" />
                <path d="M32 57L40 72L48 57H32Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.8" />
                {/* Campus Lanyard */}
                <path d="M33 58L40 70L47 58" stroke="#004AAD" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                <rect x="36.5" y="69" width="7" height="8" rx="1.5" fill="#38BDF8" stroke="#0F172A" strokeWidth="1.5" />
                {/* Neck */}
                <rect x="35.5" y="49" width="9" height="9" rx="4" fill="#F0BD99" stroke="#0F172A" strokeWidth="2.1" />
                {/* Face */}
                <rect x="26" y="24" width="28" height="29" rx="13" fill="#F6C9AA" stroke="#0F172A" strokeWidth="2.3" />
                {/* Neat Side-Part Hair */}
                <path d="M25.5 34C26 22 33 18 42 18.5C50 19 54.5 24 54.5 33C50 28 45 26 36 26.5C31 27 27.5 30 25.5 34Z" fill="#0F172A" stroke="#0F172A" strokeWidth="2" strokeLinejoin="round" />
                {/* Rectangular Glasses */}
                <rect x="28.5" y="34.5" width="9.5" height="7" rx="2.5" fill="#FFFFFF" fillOpacity="0.45" stroke="#0F172A" strokeWidth="1.9" />
                <rect x="42" y="34.5" width="9.5" height="7" rx="2.5" fill="#FFFFFF" fillOpacity="0.45" stroke="#0F172A" strokeWidth="1.9" />
                <path d="M38 38H42" stroke="#0F172A" strokeWidth="1.9" />
                <circle cx="33.2" cy="38" r="1.6" fill="#0F172A" className="avatar-eye" />
                <circle cx="46.8" cy="38" r="1.6" fill="#0F172A" className="avatar-eye" />
                <path d="M36 46C38 47.6 42 47.6 44 46" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" />
            </g>
        </svg>
    </AvatarFrame>
);

/* 6. Help Center / Support Guide Avatar (Friendly Guide + Question Badge) */
export const SupportAvatarSvg = ({ className = '' }) => (
    <div className={`hidden sm:flex relative shrink-0 select-none ${className}`} aria-hidden="true">
        <MentorAvatarSvg className="!flex" />
        <span className="absolute -top-1 -right-1 w-7 h-7 rounded-full bg-[#004AAD] border-2 border-[#0F172A] text-white text-xs font-bold flex items-center justify-center shadow-xs">
            ?
        </span>
    </div>
);
