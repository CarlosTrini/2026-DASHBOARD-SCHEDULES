interface Props {
    message: string;
}
const ErrorMsgInput = ({ message = '' }: Props) => (
    <p className="text-xs text-error dark:text-error mt-1">{message}</p>
);

export default ErrorMsgInput;