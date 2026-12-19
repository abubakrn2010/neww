
import { useState } from "react"
import { useForm } from "react-hook-form"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { z } from "zod"
import { zodResolver } from "@hookform/resolvers/zod"

import { getFolders, addFolder } from "../../api/folderApi"
import { addContact } from "../../api/contactApi"

import Modal from "../UI/Modal"
import ContactForm from "./ContactForm"
import FolderForm from "./FolderForm"

const debtSchema = z.object({
  contact_id: z.string().min(1, "Select a contact"),
  direction: z.string().min(1, "Select a direction"),
  amount: z.string().min(1, "Enter an amount"),
  currency: z.string().min(1, "Enter a currency"),
  description: z.string(),
  due_date: z.string(),
})

export default function DebtForm({
  contacts,
  defaultValues,
  submit,
  close,
}: any) {
  const [contactOpen, setContactOpen] = useState(false)
  const [folderOpen, setFolderOpen] = useState(false)
  const [folderFilter, setFolderFilter] = useState("")
  const [newContacts, setNewContacts] = useState<any[]>([])

  const queryClient = useQueryClient()

  const { data: folders } = useQuery({
    queryKey: ["folders"],
    queryFn: getFolders,
  })

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(debtSchema),
    defaultValues: defaultValues || {
      contact_id: "",
      direction: "they_owe_me",
      amount: "",
      currency: "USD",
      description: "",
      due_date: "",
    },
  })

const folderMutation = useMutation({
  mutationFn: addFolder,
  onSuccess: (folder) => {
    queryClient.invalidateQueries({ queryKey: ["folders"] })
    setFolderFilter(folder.id)
    setFolderOpen(false)
  },
})

  const contactMutation = useMutation({
    mutationFn: addContact,
    onSuccess: (contact) => {
      queryClient.invalidateQueries({ queryKey: ["contacts"] })
      setNewContacts((old: any[]) => [...old, contact])
      setValue("contact_id", contact.id)
      setContactOpen(false)
    },
  })

  const allContacts = [...(contacts || []), ...newContacts]

  const filteredContacts = folderFilter
    ? allContacts.filter((contact: any) => contact.folder_id === folderFilter)
    : allContacts

 async function saveFolder(values: any) {
  return await folderMutation.mutateAsync(values)
}
  async function saveContact(values: any) {
    contactMutation.mutate(values)
  }

  function saveDebt(data: any) {
    submit({
      ...data,
      amount: Number(data.amount),
      due_date: data.due_date || null,
    })
  }

  return (
    <>
      <form onSubmit={handleSubmit(saveDebt)} className="flex flex-col gap-4">
        <div>
          <label className="block mb-1 text-sm font-medium">Contact</label>

          <select
            {...register("contact_id")}
            className="w-full border rounded-lg p-3"
          >
            <option value="">Select contact</option>

            {filteredContacts.map((contact: any) => (
              <option key={contact.id} value={contact.id}>
                {contact.name}
              </option>
            ))}
          </select>

          <p className="text-red-500 text-sm">
            {errors.contact_id?.message as string}
          </p>

          <button
            type="button"
            onClick={() => setContactOpen(true)}
            className="text-blue-600 text-sm mt-2"
          >
            + Add Contact
          </button>
        </div>

        <div>
          <label className="block mb-1 text-sm font-medium">Folder</label>

          <select
            value={folderFilter}
            onChange={(e) => {
              setFolderFilter(e.target.value)
            }}
            className="w-full border rounded-lg p-3"
          >
            <option value="">All folders</option>

            {folders?.map((folder: any) => (
              <option key={folder.id} value={folder.id}>
                {folder.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setFolderOpen(true)}
            className="text-blue-600 text-sm mt-2"
          >
            + Add Folder
          </button>
        </div>

        <div>
          <label className="block mb-1 text-sm font-medium">Direction</label>

          <select {...register("direction")} className="w-full border rounded-lg p-3">
            <option value="they_owe_me">They owe me</option>
            <option value="i_owe_them">I owe them</option>
          </select>
        </div>

        <div>
          <label className="block mb-1 text-sm font-medium">Amount</label>

          <input
            type="number"
            step="0.01"
            {...register("amount")}
            className="w-full border rounded-lg p-3"
            placeholder="Enter amount"
          />

          <p className="text-red-500 text-sm">
            {errors.amount?.message as string}
          </p>
        </div>

        <div>
          <label className="block mb-1 text-sm font-medium">Currency</label>

          <input
            {...register("currency")}
            className="w-full border rounded-lg p-3"
            placeholder="USD"
          />
        </div>

        <div>
          <label className="block mb-1 text-sm font-medium">Description</label>

          <textarea
            {...register("description")}
            className="w-full border rounded-lg p-3"
            placeholder="Description"
            rows={3}
          />
        </div>

        <div>
          <label className="block mb-1 text-sm font-medium">Due date</label>

          <input
            type="date"
            {...register("due_date")}
            className="w-full border rounded-lg p-3"
          />
        </div>

        <div className="flex justify-end gap-3 mt-2">
          <button
            type="button"
            onClick={close}
            className="px-5 py-2 rounded-lg border"
          >
            Cancel
          </button>

          <button
            type="submit"
            className="px-5 py-2 rounded-lg bg-blue-600 text-white"
          >
            Save Debt
          </button>
        </div>
      </form>

      <Modal
        open={contactOpen}
        close={() => setContactOpen(false)}
        zIndex="z-[60]"
      >
        <h2 className="text-xl font-semibold mb-5">Add Contact</h2>

        <ContactForm
          folders={folders || []}
          submit={saveContact}
          close={() => setContactOpen(false)}
          openFolder={() => setFolderOpen(true)}
        />
      </Modal>

      <Modal
        open={folderOpen}
        close={() => setFolderOpen(false)}
        zIndex="z-[70]"
      >
        <h2 className="text-xl font-semibold mb-5">Add Folder</h2>

        <FolderForm
          submit={saveFolder}
          close={() => setFolderOpen(false)}
        />
      </Modal>
    </>
  )
}
