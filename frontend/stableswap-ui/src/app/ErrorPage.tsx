export default function ErrorPage() {
  return <div className={'flex flex-col gap-[16px] flex-grow items-center justify-center max-w-[700px] mx-auto text-center'}>
    <h3>Page not found</h3>
    <p>Sorry, the page you are looking for doesn't exist or has been moved.<br/> Here are some helpful links:</p>
    <a className={'button-small !py-[6px] !px-[12px] max-w-[160px]'} href="/">Go back</a>
  </div>;
}
