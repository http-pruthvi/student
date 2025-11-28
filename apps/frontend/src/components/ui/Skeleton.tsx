export const Skeleton = ({
    className = '',
    variant = 'default'
}: {
    className?: string;
    variant?: 'default' | 'circle' | 'text';
}) => {
    const baseClasses = 'animate-pulse bg-gray-200 dark:bg-gray-700';
    const variantClasses = {
        default: 'rounded',
        circle: 'rounded-full',
        text: 'rounded h-4',
    };

    return (
        <div className={`${baseClasses} ${variantClasses[variant]} ${className}`} />
    );
};

export const DocumentCardSkeleton = () => (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
        <div className="flex justify-between mb-4">
            <Skeleton className="h-6 w-24" />
            <Skeleton variant="circle" className="h-6 w-6" />
        </div>
        <Skeleton className="h-6 w-3/4 mb-2" />
        <Skeleton variant="text" className="w-full mb-4" />
        <div className="space-y-2 mb-4">
            <Skeleton variant="text" className="w-full" />
            <Skeleton variant="text" className="w-2/3" />
            <Skeleton variant="text" className="w-1/2" />
        </div>
        <div className="flex space-x-2">
            <Skeleton className="h-10 flex-1" />
            <Skeleton className="h-10 flex-1" />
            <Skeleton className="h-10 flex-1" />
        </div>
    </div>
);

export const DashboardCardSkeleton = () => (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
        <Skeleton className="h-8 w-48 mb-4" />
        <Skeleton variant="text" className="w-full mb-2" />
        <Skeleton variant="text" className="w-3/4 mb-4" />
        <Skeleton className="h-10 w-32" />
    </div>
);
