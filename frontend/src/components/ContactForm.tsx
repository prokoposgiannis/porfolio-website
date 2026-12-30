import { useRef, useState, type ChangeEvent, type SubmitEvent } from "react";
import { sendContactMessage, type ContactRequest } from "@/lib/api";
import { CONTACT_EMAIL } from "@/lib/site";

type FormData = Required<{ [K in keyof ContactRequest]: string }>;

const EMPTY: FormData = { name: "", email: "", message: "", website: "" };

const fieldClass = (invalid: boolean) =>
  `w-full px-3 py-2 border ${
    invalid ? "border-red-800" : "border-gray-300"
  } rounded-md focus:outline-none focus:ring-2 focus:ring-gray-900`;

export default function ContactForm() {
  const [formData, setFormData] = useState<FormData>(EMPTY);
  const [isFieldEmpty, setIsFieldEmpty] = useState(false);
  const [status, setStatus] = useState("Submit");
  const emailRef = useRef<HTMLInputElement>(null);

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (formData.email === "" || formData.message === "") {
      setIsFieldEmpty(true);
      if (formData.email === "") emailRef.current?.focus();
      return;
    }

    setIsFieldEmpty(false);
    setStatus("Sending..");
    try {
      await sendContactMessage({
        email: formData.email,
        message: formData.message,
        name: formData.name === "" ? null : formData.name,
        website: formData.website === "" ? null : formData.website,
      });
      setFormData(EMPTY);
      setStatus("Sent!");
    } catch {
      setStatus(`Something went wrong. Please contact ${CONTACT_EMAIL}`);
    }
  };

  return (
    <div className="w-full h-full md:pr-5">
      <form onSubmit={handleSubmit} className="h-fit w-full mx-auto p-4 bg-gray-100 shadow-xl rounded-xl">
        <div className="mb-4">
          <label htmlFor="name" className="block text-gray-900 font-medium mb-2">
            Name
          </label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            className={fieldClass(false)}
          />
        </div>
        <div className="mb-4">
          <label htmlFor="email" className="block text-gray-900 font-medium mb-2">
            Email
          </label>
          <input
            type="email"
            id="email"
            name="email"
            placeholder={isFieldEmpty ? "REQUIRED" : ""}
            value={formData.email}
            onChange={handleChange}
            ref={emailRef}
            className={fieldClass(isFieldEmpty)}
          />
        </div>
        <div className="mb-4">
          <label htmlFor="message" className="block text-gray-900 font-medium mb-2">
            Message
          </label>
          <textarea
            id="message"
            name="message"
            placeholder={isFieldEmpty ? "REQUIRED" : ""}
            value={formData.message}
            onChange={handleChange}
            className={fieldClass(isFieldEmpty)}
          />
        </div>
        <div aria-hidden="true" className="absolute -left-[9999px]">
          <label htmlFor="website">Leave this field empty</label>
          <input
            type="text"
            id="website"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={formData.website}
            onChange={handleChange}
          />
        </div>
        <div className="text-center">
          <button
            type="submit"
            className="font-bold text-gray-900 py-2 transition-transform duration-10 transform hover:scale-110"
          >
            {status}
          </button>
        </div>
      </form>
    </div>
  );
}
