import { useEffect, useState } from 'react';
import { SendTransactionError } from '@trezoa/web3.js';
import './FormError.css';

interface Props {
  error: Error | null;
}

export function FormError({ error }: Props) {
  const [message, setMessage] = useState<string>('');
  const [details, setDetails] = useState<string[]>([]);
  const [showDetails, setShowDetails] = useState<boolean>(false);

  const handleShowDetails = () => {
    if (details.length > 0) {
      setShowDetails(!showDetails);
    }
  };

  useEffect(() => {
    if (error) {
      if (error instanceof SendTransactionError) {
        const { message, logs } = error.transactionError;
        setMessage(message);
        if (Array.isArray(logs) && logs.length > 0) {
          setDetails(logs);
        }
      } else {
        setMessage(error.message);
        setDetails([]);
        setShowDetails(false);
      }
    } else {
      setMessage('');
      setDetails([]);
      setShowDetails(false);
    }
  }, [error]);

  return <>
    {message && <div className="form-error">
      <div className={'form-error-title'} onClick={handleShowDetails}>
        <h4>{message}</h4>
        {details && details.length > 0 &&
          <button className={`form-error-details-button${showDetails ? ' open' : ''}`} type={'button'}>
            <img src="/assets/icons/chevron-down.svg" alt="Details..." />
          </button>}
      </div>
      {showDetails && details && details.length > 0 && <div className={'form-error-details'}>
        {details.map((item, key) => <p key={key}>{item}</p>)}
      </div>}
    </div>}
  </>;
}
