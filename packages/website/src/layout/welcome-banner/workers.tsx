interface WorkerHeadProps {
  drawing: string;
}

// A head is drawn 222 by 200 with its linework in the centre, so it lines up as an icon does.
export function WorkerHead({ drawing }: WorkerHeadProps) {
  return <img src={drawing} alt="" className="aspect-111/100 w-8 shrink-0 sm:w-10.5" />;
}
