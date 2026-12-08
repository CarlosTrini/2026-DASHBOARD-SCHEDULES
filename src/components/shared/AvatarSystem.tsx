import Avatar from "../ui/avatar/Avatar";
import AvatarText from "../ui/avatar/AvatarText";

interface Props {
    image?: string;
    text?: string;
    size?: "xsmall" | "small" | "medium" | "large" | "xlarge" | "xxlarge"; // Avatar size
}

const AvatarSystem = ({ image, text = 'UserSystem', size = 'small' }: Props) => {
    return (
        <>
            {
                image ? (
                    <Avatar
                        src={image}
                        alt={`${text} - avatar`}
                        size={size}
                    />
                ) : (
                    <AvatarText
                        name={`${text} - avatar`}
                        size={size}
                    />
                )
            }

        </>
    )
}

export default AvatarSystem;
