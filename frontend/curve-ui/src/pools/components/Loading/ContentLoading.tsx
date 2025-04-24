import './ContentLoading.css';

export function ContentLoading() {
  return <div className={'page-content-loading pulse-state'}>
    <div className="pools-content-spinner">
      <img className="loading" src="/assets/icons/loading.svg" alt="Loading..." />
    </div>
    <span>Loading...</span>
  </div>;
}
