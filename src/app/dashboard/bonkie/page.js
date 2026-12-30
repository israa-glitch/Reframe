'use client';
import dynamic from 'next/dynamic';

// The game starts with a random scenario, so it is rendered in the browser only.
const Bonkie = dynamic(() => import('@/components/features/bonkie/Bonkie'), { ssr: false });

export default function BonkiePage() {
    return <Bonkie />;
}
