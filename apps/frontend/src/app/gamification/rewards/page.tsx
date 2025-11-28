'use client';

import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import Card, { CardBody } from '@/components/ui/Card';
import Button from '@/components/ui/Button';

interface RewardItem {
    id: string;
    name: string;
    description: string;
    cost: number;
    icon: string;
    type: 'avatar' | 'theme' | 'badge';
    purchased: boolean;
}

export default function RewardsStorePage() {
    const { user, updateUser } = useAuth();
    const [items, setItems] = useState<RewardItem[]>([
        { id: '1', name: 'Space Explorer', description: 'Unlock the space explorer avatar', cost: 500, icon: '👨‍🚀', type: 'avatar', purchased: false },
        { id: '2', name: 'Dark Mode Pro', description: 'Exclusive dark mode theme', cost: 1000, icon: '🌙', type: 'theme', purchased: false },
        { id: '3', name: 'Scholar Badge', description: 'Show off your dedication', cost: 300, icon: '🎓', type: 'badge', purchased: false },
        { id: '4', name: 'Wizard Hat', description: 'Magical avatar accessory', cost: 450, icon: '🧙‍♂️', type: 'avatar', purchased: false },
        { id: '5', name: 'Golden Frame', description: 'Gold border for your profile', cost: 2000, icon: '🖼️', type: 'theme', purchased: false },
        { id: '6', name: 'Early Bird', description: 'Badge for morning learners', cost: 150, icon: '🌅', type: 'badge', purchased: false },
    ]);

    const handlePurchase = (item: RewardItem) => {
        if (!user || (user.points || 0) < item.cost) return;

        // Deduct points
        updateUser({ points: (user.points || 0) - item.cost });

        // Mark as purchased (in a real app, this would be an API call)
        setItems(items.map(i => i.id === item.id ? { ...i, purchased: true } : i));

        alert(`You purchased ${item.name}!`);
    };

    return (
        <div className="min-h-screen bg-gray-50 py-12">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center mb-12">
                    <h1 className="text-4xl font-bold text-gray-900 mb-4">Rewards Store</h1>
                    <p className="text-xl text-gray-600">Spend your hard-earned points on exclusive items!</p>
                    <div className="mt-6 inline-flex items-center bg-white px-6 py-3 rounded-full shadow-md">
                        <span className="text-2xl mr-2">💎</span>
                        <span className="text-2xl font-bold text-blue-600">{user?.points || 0} Points</span>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {items.map((item) => (
                        <Card key={item.id} className="hover:shadow-lg transition-shadow duration-200">
                            <CardBody className="p-6 flex flex-col items-center text-center">
                                <div className="text-6xl mb-4">{item.icon}</div>
                                <h3 className="text-xl font-bold text-gray-900 mb-2">{item.name}</h3>
                                <p className="text-gray-500 mb-4">{item.description}</p>
                                <div className="mt-auto">
                                    {item.purchased ? (
                                        <span className="inline-flex items-center px-4 py-2 rounded-full bg-green-100 text-green-800 font-medium">
                                            ✅ Purchased
                                        </span>
                                    ) : (
                                        <Button
                                            onClick={() => handlePurchase(item)}
                                            disabled={(user?.points || 0) < item.cost}
                                            variant={(user?.points || 0) >= item.cost ? 'primary' : 'outline'}
                                            className="w-full"
                                        >
                                            Buy for {item.cost} 💎
                                        </Button>
                                    )}
                                </div>
                            </CardBody>
                        </Card>
                    ))}
                </div>
            </div>
        </div>
    );
}
